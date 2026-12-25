import { writeFileSync } from "node:fs";

const API_URL =
  process.env.JOBS_API_URL ||
  "https://hiddenjobmarket-backend.onrender.com/api/public/jobs?limit=100";
const SITE_URL = "https://hiddenjobmarket.live";
const WHATSAPP_URL = "https://whatsapp.com/channel/0029VbCKlmvDTkK8dtSTT33v";

function cleanCell(value, fallback = "-") {
  const str = String(value || "")
    .replace(/\|/g, "/")
    .replace(/\s+/g, " ")
    .trim();
  return str || fallback;
}

function cleanSalary(salary) {
  const text = cleanCell(salary, "");
  if (
    !text ||
    /^(not disclosed|not mentioned|na|n\/a|none|null|salary not mentioned|best in industry)$/i.test(
      text,
    )
  ) {
    return "-";
  }
  return text;
}

function isInternshipRole(job) {
  const blob = `${job.job_type || ""} ${job.role_title || ""} ${job.eligibility_batch || ""}`.toLowerCase();
  return (
    blob.includes("intern") ||
    blob.includes("apprentice") ||
    blob.includes("hackathon") ||
    blob.includes("2027")
  );
}

function buildTable(jobs) {
  if (jobs.length === 0) {
    return "_Updating active openings shortly — browse live listings on [HiddenJobMarket](https://hiddenjobmarket.live/jobs)._";
  }

  const lines = [
    "| Company | Role | Batch | Location | Pay / Stipend | Direct Apply |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  for (const job of jobs) {
    const company = cleanCell(job.company_name);
    const role = cleanCell(job.role_title);
    const batch = cleanCell(job.eligibility_batch, "2025 / 2026 / 2027");
    const location = cleanCell(job.location, "India");
    const pay = cleanSalary(job.salary);
    const jobUrl = `${SITE_URL}/jobs/${encodeURIComponent(job.job_slug)}`;
    lines.push(
      `| **${company}** | ${role} | ${batch} | ${location} | ${pay} | **[Apply ↗](${jobUrl})** |`,
    );
  }

  return lines.join("\n");
}

async function main() {
  const res = await fetch(API_URL, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`API returned HTTP ${res.status}`);
  }

  const data = await res.json();
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];

  const internshipsAnd2027 = jobs.filter(isInternshipRole).slice(0, 45);
  const fullTimeFreshers = jobs.filter((j) => !isInternshipRole(j)).slice(0, 45);
  const updatedDate = new Date().toISOString().slice(0, 10);

  const readme = `# 🚀 2027 & 2026 Batch Tech Internships & Off-Campus Jobs (India)

Curated list of **verified off-campus fresher jobs, paid tech internships, and hiring drives** in India — updated automatically every 6 hours with **direct official company portal links** (no signup walls, no spam).

🌐 **Live Searchable Portal:** **[HiddenJobMarket.live](${SITE_URL}/)**  
🔥 **January 2027 Hiring:** [hiddenjobmarket.live/jobs/january-2027](${SITE_URL}/jobs/january-2027)  
💻 **2027 Batch Internships:** [hiddenjobmarket.live/jobs/internships-2027-batch](${SITE_URL}/jobs/internships-2027-batch)  
🏡 **Work From Home / Remote:** [hiddenjobmarket.live/jobs/work-from-home](${SITE_URL}/jobs/work-from-home)  
🔎 **Free LinkedIn & ATS X-Ray Tool:** [hiddenjobmarket.live/tools/linkedin-search](${SITE_URL}/tools/linkedin-search)  
📲 **Instant Alerts:** [Join WhatsApp Channel](${WHATSAPP_URL})

> **Last synced:** \`${updatedDate}\` · **Total active tracked roles:** \`${jobs.length}\`

---

## 💻 Internships, Apprenticeships & 2027 Batch Drives (${internshipsAnd2027.length})

${buildTable(internshipsAnd2027)}

---

## 🏢 Off-Campus Fresher & Graduate Roles (${fullTimeFreshers.length})

${buildTable(fullTimeFreshers)}

---

## 🗺️ Browse by City, Degree & Company

- **Cities:** [Bengaluru](${SITE_URL}/jobs/in/bengaluru) · [Hyderabad](${SITE_URL}/jobs/in/hyderabad) · [Pune](${SITE_URL}/jobs/in/pune) · [Mumbai](${SITE_URL}/jobs/in/mumbai) · [Delhi NCR](${SITE_URL}/jobs/in/delhi-ncr) · [Remote](${SITE_URL}/jobs/in/remote)
- **Batches:** [2027 Batch](${SITE_URL}/jobs/batch/2027) · [2026 Batch](${SITE_URL}/jobs/batch/2026) · [2025 Batch](${SITE_URL}/jobs/batch/2025) · [2024 Batch](${SITE_URL}/jobs/batch/2024)
- **Tracks:** [All Off-Campus Drives](${SITE_URL}/jobs/off-campus-drives) · [High-Paying Fresher Jobs](${SITE_URL}/jobs/high-paying-fresher-jobs) · [Hackathons](${SITE_URL}/hackathons) · [Hiring Companies](${SITE_URL}/companies)

---

⭐ **Star this repository** to keep it bookmarked during placement season, and check [HiddenJobMarket](${SITE_URL}/jobs) for real-time updates.
`;

  writeFileSync("README.md", readme, "utf8");
  console.log(
    `Updated README.md with ${internshipsAnd2027.length} internships/2027 roles and ${fullTimeFreshers.length} fresher roles.`,
  );
}

main().catch((err) => {
  console.error("Failed to sync jobs:", err);
  process.exit(1);
});
