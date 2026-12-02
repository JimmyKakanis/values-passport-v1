import * as admin from "firebase-admin";
import { setGlobalOptions } from "firebase-functions/v2";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import {
  graphClientSecret,
  graphTenantId,
  graphClientId,
  graphSenderUpn,
  graphReplyToEmail,
  appPublicUrl,
} from "./config";
import { acquireGraphAccessToken, sendMailWithGraph } from "./graphMail";
import { escapeHtml } from "./mail";
import { runWeeklyDigests } from "./digestWeekly";
import { runUnseenStampsEmails } from "./unseenStampsEmail";
import { parseFamilyRecapRequest, runFamilyRecapEmails } from "./familyRecapSend";
import { parseStudentWrapupRequest, runStudentWrapupEmails } from "./studentWrapupSend";
import { validateTypingScore } from "./typingScoreValidation";

admin.initializeApp();

setGlobalOptions({ region: "australia-southeast1", maxInstances: 20 });

function graphConfigFromEnv() {
  return {
    tenantId: graphTenantId.value(),
    clientId: graphClientId.value(),
    clientSecret: graphClientSecret.value(),
    senderUpn: graphSenderUpn.value(),
    replyTo: graphReplyToEmail.value(),
  };
}

function sentAchievementDocId(studentId: string, achievementId: string): string {
  const raw = `${studentId}__${achievementId}`;
  return raw.replace(/[/.#$\[\]]/g, "_");
}

export const onAchievementEmailQueued = onDocumentCreated(
  {
    document: "achievement_email_queue/{docId}",
    secrets: [graphClientSecret],
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data() as {
      studentId?: string;
      achievementId?: string;
      achievementTitle?: string;
      achievementDescription?: string;
    };
    const queueRef = snap.ref;
    const studentId = data.studentId;
    const achievementId = data.achievementId;
    const achievementTitle = data.achievementTitle;
    if (!studentId || !achievementId || !achievementTitle) {
      await queueRef.delete().catch(() => undefined);
      return;
    }

    const db = admin.firestore();
    const studentSnap = await db.doc(`students/${studentId}`).get();
    if (!studentSnap.exists) {
      await queueRef.delete().catch(() => undefined);
      return;
    }
    const student = studentSnap.data() as { name?: string; email?: string };
    const toEmail = student.email;
    if (!toEmail) {
      await queueRef.delete().catch(() => undefined);
      return;
    }

    const emailKey = toEmail.toLowerCase();
    const prefSnap = await db.doc(`email_preferences/${emailKey}`).get();
    const prefs = prefSnap.data() as { achievementEmailEnabled?: boolean } | undefined;
    if (!prefSnap.exists || prefs?.achievementEmailEnabled !== true) {
      await queueRef.delete().catch(() => undefined);
      return;
    }

    const sentId = sentAchievementDocId(studentId, achievementId);
    const sentRef = db.doc(`achievement_email_sent/${sentId}`);
    const sentSnap = await sentRef.get();
    if (sentSnap.exists) {
      await queueRef.delete().catch(() => undefined);
      return;
    }

    const g = graphConfigFromEnv();
    const tokenRes = await acquireGraphAccessToken(g);
    if (!tokenRes.ok) {
      console.error("Achievement email: Graph token failed:", tokenRes.error);
      return;
    }

    const appUrl = appPublicUrl.value().replace(/\/$/, "");
    const subject = `Achievement unlocked: ${achievementTitle}`;
    const desc = data.achievementDescription
      ? escapeHtml(data.achievementDescription.slice(0, 500))
      : "";
    const html = `<p>Hi ${escapeHtml(student.name || "there")},</p><p>You unlocked <strong>${escapeHtml(achievementTitle)}</strong> in Values Passport.</p>${desc ? `<p>${desc}</p>` : ""}<p><a href="${appUrl}/#/achievements">View your achievements</a></p>`;

    const result = await sendMailWithGraph(
      tokenRes.accessToken,
      g.senderUpn,
      toEmail,
      subject,
      html,
      g.replyTo
    );

    if (result.ok) {
      await sentRef.set({
        studentId,
        studentName: student.name || "",
        toEmail,
        achievementId,
        achievementTitle,
        subject,
        htmlBody: html,
        sentAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await queueRef.delete().catch(() => undefined);
    } else {
      console.error("Achievement email Graph error:", result.error);
    }
  }
);

export const onSignatureRecordDigestEvent = onDocumentCreated(
  "signatures/{sigId}",
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const d = snap.data() as {
      studentId?: string;
      subject?: string;
      value?: string;
      teacherName?: string;
      timestamp?: number;
    };
    if (!d.studentId || !d.subject || !d.value) return;

    await admin.firestore().collection("digest_stamp_events").add({
      studentId: d.studentId,
      subject: d.subject,
      value: d.value,
      teacherName: d.teacherName || "",
      createdAt: typeof d.timestamp === "number" ? d.timestamp : Date.now(),
    });
  }
);

export const sendWeeklyDigestEmails = onSchedule(
  {
    schedule: "every friday 17:00",
    timeZone: "Australia/Sydney",
    secrets: [graphClientSecret],
  },
  async () => {
    const periodId = new Date().toISOString().slice(0, 10);
    const g = graphConfigFromEnv();
    await runWeeklyDigests({
      graph: g,
      appUrl: appPublicUrl.value(),
      periodId,
    });
  }
);

/** Email students who have 5+ stamps newer than lastLoginAt and have not opened the app since. */
export const sendUnseenStampsEmails = onSchedule(
  {
    schedule: "every day 16:00",
    timeZone: "Australia/Sydney",
    secrets: [graphClientSecret],
  },
  async () => {
    const g = graphConfigFromEnv();
    await runUnseenStampsEmails({
      graph: g,
      appUrl: appPublicUrl.value(),
    });
  }
);

/** Admin-triggered school-wide blast for all students with 5+ unseen stamps (ignores opt-in). */
export const onUnseenEmailBlastRequested = onDocumentCreated(
  {
    document: "unseen_email_blast_requests/{reqId}",
    secrets: [graphClientSecret],
    timeoutSeconds: 300,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data() as {
      status?: string;
      requireOptIn?: boolean;
    };
    if (data.status && data.status !== "PENDING") return;

    await snap.ref.set(
      {
        status: "PROCESSING",
        startedAt: Date.now(),
      },
      { merge: true }
    );

    try {
      const g = graphConfigFromEnv();
      const result = await runUnseenStampsEmails(
        {
          graph: g,
          appUrl: appPublicUrl.value(),
        },
        { requireOptIn: data.requireOptIn === true }
      );

      await snap.ref.set(
        {
          status: "COMPLETED",
          result,
          completedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("onUnseenEmailBlastRequested error:", msg);
      await snap.ref.set(
        {
          status: "FAILED",
          error: msg,
          completedAt: Date.now(),
        },
        { merge: true }
      );
    }
  }
);

/** Admin-triggered Family Year-in-Review send (test one student, or school-wide). */
export const onFamilyRecapBlastRequested = onDocumentCreated(
  {
    document: "family_recap_blast_requests/{reqId}",
    secrets: [graphClientSecret],
    timeoutSeconds: 540,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data() as Record<string, unknown> & { status?: string };
    if (data.status && data.status !== "PENDING") return;

    await snap.ref.set(
      {
        status: "PROCESSING",
        startedAt: Date.now(),
      },
      { merge: true }
    );

    try {
      const g = graphConfigFromEnv();
      const options = parseFamilyRecapRequest(data);
      const result = await runFamilyRecapEmails({ graph: g }, options);

      await snap.ref.set(
        {
          status: "COMPLETED",
          result,
          completedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("onFamilyRecapBlastRequested error:", msg);
      await snap.ref.set(
        {
          status: "FAILED",
          error: msg,
          completedAt: Date.now(),
        },
        { merge: true }
      );
    }
  }
);

/** Admin-triggered Student 2026 wrap-up send (test one student, or school-wide). */
export const onStudentWrapupBlastRequested = onDocumentCreated(
  {
    document: "student_wrapup_blast_requests/{reqId}",
    secrets: [graphClientSecret],
    timeoutSeconds: 540,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data() as Record<string, unknown> & { status?: string };
    if (data.status && data.status !== "PENDING") return;

    await snap.ref.set(
      {
        status: "PROCESSING",
        startedAt: Date.now(),
      },
      { merge: true }
    );

    try {
      const g = graphConfigFromEnv();
      const options = parseStudentWrapupRequest(data);
      const result = await runStudentWrapupEmails(
        { graph: g, appUrl: appPublicUrl.value() },
        options
      );

      await snap.ref.set(
        {
          status: "COMPLETED",
          result,
          completedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("onStudentWrapupBlastRequested error:", msg);
      await snap.ref.set(
        {
          status: "FAILED",
          error: msg,
          completedAt: Date.now(),
        },
        { merge: true }
      );
    }
  }
);

export { validateTypingScore };
