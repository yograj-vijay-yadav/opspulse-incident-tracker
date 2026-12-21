import "dotenv/config";
import mongoose from "mongoose";
import Incident from "./models/Incident.js";

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/opspulse";

const buildSeedIncidents = () => {
  const now = Date.now();
  const hoursAgo = (hours) => new Date(now - hours * 60 * 60 * 1000);
  const systemNote = (text, createdAt) => ({
    text,
    author: "OpsPulse System",
    isSystemEvent: true,
    createdAt,
    updatedAt: createdAt,
  });
  const manualNote = (text, author, createdAt) => ({
    text,
    author,
    isSystemEvent: false,
    createdAt,
    updatedAt: createdAt,
  });

  return [
    {
      seedKey: "seed-k8s-prod",
      title: "Production Kubernetes API server returning 503 errors",
      service: "k8s-prod",
      severity: "P1",
      status: "Investigating",
      assignee: "Aarav Mehta",
      description:
        "Control-plane nodes in the ap-south-1 production cluster intermittently return 503 responses. kubectl commands and deployment rollouts are failing across two namespaces.",
      createdAt: hoursAgo(2.5),
      updatedAt: hoursAgo(0.6),
      resolvedAt: null,
      notes: [
        systemNote(
          "Incident created with severity P1, status Open, assigned to Aarav Mehta.",
          hoursAgo(2.5)
        ),
        systemNote('Status changed from "Open" to "Investigating".', hoursAgo(2.3)),
        manualNote(
          "etcd latency is high on the primary control-plane node. Failing over to the standby node and watching API server error rates.",
          "Aarav Mehta",
          hoursAgo(0.6)
        ),
      ],
    },
    {
      seedKey: "seed-auth-api",
      title: "OAuth token refresh endpoint returning elevated 500 errors",
      service: "auth-api",
      severity: "P2",
      status: "Open",
      assignee: "Priya Nair",
      description:
        "About 8% of token refresh requests fail with HTTP 500 after the latest signing key rotation. Mobile clients are retrying and retry volume is increasing.",
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(2.8),
      resolvedAt: null,
      notes: [
        systemNote(
          "Incident created with severity P2, status Open, assigned to Priya Nair.",
          hoursAgo(3)
        ),
        manualNote(
          "Checking token signing key rotation logs and auth-api pod memory usage.",
          "Priya Nair",
          hoursAgo(2.8)
        ),
      ],
    },
    {
      seedKey: "seed-payment-gateway",
      title: "Payment gateway checkout timeouts during evening peak",
      service: "payment-gateway",
      severity: "P1",
      status: "Resolved",
      assignee: "Rohan Kulkarni",
      description:
        "Checkout requests to the payment provider timed out after 10 seconds during the evening traffic peak. Several customers saw failed payments.",
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(7),
      resolvedAt: hoursAgo(7),
      notes: [
        systemNote(
          "Incident created with severity P2, status Open, assigned to Rohan Kulkarni.",
          hoursAgo(8)
        ),
        systemNote('Status changed from "Open" to "Investigating".', hoursAgo(7.75)),
        systemNote('Severity changed from "P2" to "P1".', hoursAgo(7.5)),
        manualNote(
          "Rolled back the gateway timeout configuration and confirmed the checkout success rate recovered.",
          "Rohan Kulkarni",
          hoursAgo(7.2)
        ),
        systemNote('Status changed from "Investigating" to "Resolved".', hoursAgo(7)),
      ],
    },
    {
      seedKey: "seed-redis-cache",
      title: "Session cache evictions spiking on Redis cluster",
      service: "redis-cache",
      severity: "P3",
      status: "Investigating",
      assignee: "Sneha Iyer",
      description:
        "The primary Redis shard is evicting session keys at a high rate. Some users are being signed out when they switch between web and mobile clients.",
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(4),
      resolvedAt: null,
      notes: [
        systemNote(
          "Incident created with severity P3, status Open, assigned to Sneha Iyer.",
          hoursAgo(30)
        ),
        systemNote('Status changed from "Open" to "Investigating".', hoursAgo(29.5)),
        manualNote(
          "Eviction rate is still above 20%. Reviewing the maxmemory policy and shard balance.",
          "Sneha Iyer",
          hoursAgo(4)
        ),
      ],
    },
    {
      seedKey: "seed-ci-runner",
      title: "CI runner pool exhausted delaying nightly builds",
      service: "ci-runner",
      severity: "P4",
      status: "Resolved",
      assignee: "Vikram Desai",
      description:
        "All shared CI runners were busy for over three hours. Nightly builds and integration test pipelines queued and missed their delivery window.",
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(48),
      resolvedAt: hoursAgo(48),
      notes: [
        systemNote(
          "Incident created with severity P4, status Open, assigned to Vikram Desai.",
          hoursAgo(72)
        ),
        systemNote('Status changed from "Open" to "Investigating".', hoursAgo(71.5)),
        manualNote(
          "Added four temporary runners to clear the nightly build queue.",
          "Vikram Desai",
          hoursAgo(50)
        ),
        systemNote('Status changed from "Investigating" to "Resolved".', hoursAgo(48)),
      ],
    },
    {
      seedKey: "seed-cdn-edge",
      title: "CDN edge nodes serving stale static assets in EU region",
      service: "cdn-edge",
      severity: "P2",
      status: "Open",
      assignee: "Unassigned",
      description:
        "Several European edge locations continue to serve the previous release of static assets after cache invalidation. Users see mismatched frontend bundle versions.",
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6),
      resolvedAt: null,
      notes: [
        systemNote(
          "Incident created with severity P2, status Open, assigned to Unassigned.",
          hoursAgo(6)
        ),
      ],
    },
  ];
};

const runSeed = async () => {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });

  const seedIncidents = buildSeedIncidents();
  let inserted = 0;
  let skipped = 0;

  for (const seedItem of seedIncidents) {
    const existing = await Incident.findOne({ seedKey: seedItem.seedKey });
    if (existing) {
      skipped += 1;
      continue;
    }

    try {
      const incident = new Incident(seedItem);
      await incident.save({ timestamps: false });
      inserted += 1;
    } catch (error) {
      if (error.code === 11000) {
        skipped += 1;
      } else {
        throw error;
      }
    }
  }

  console.log(
    `Seed complete: ${inserted} inserted, ${skipped} skipped (already present). Existing incidents were not modified.`
  );
};

runSeed()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
