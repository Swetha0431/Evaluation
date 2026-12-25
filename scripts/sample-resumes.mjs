import { mkdirSync, writeFileSync } from "node:fs";

const profiles = [
  ["Alex Rowan", "Node.js, TypeScript, MySQL", "Built a Node.js API in TypeScript and backed it with MySQL."],
  ["Jamie Vale", "Nodejs, TypeScript", "Maintained Nodejs services and wrote TypeScript integration tests."],
  ["Sam Linden", "Node.js, MySQL", "Developed Node.js services and tuned MySQL queries."],
  ["Taylor Wren", "TypeScript, MySQL", "Built TypeScript interfaces and wrote MySQL reporting queries."],
  ["Robin Ash", "Node.js, Express", "Created Express endpoints on Node.js for inventory workflows."],
  ["Jordan Finch", "Python, FastAPI, MySQL", "Built FastAPI endpoints in Python with MySQL storage."],
  ["Casey Morgan", "Python, SQL, Tableau", "Prepared SQL datasets and published Tableau dashboards."],
  ["Drew Sage", "Java, Spring, PostgreSQL", "Maintained a Spring application with PostgreSQL."],
  ["Avery Brooks", "TypeScript, React", "Built accessible React interfaces using TypeScript."],
  ["Morgan Bell", "Excel, Power BI", "Built Power BI reports and reconciled data in Excel."],
];

const directory = new URL("../sample-resumes/", import.meta.url);
mkdirSync(directory, { recursive: true });

for (const [index, [name, skills, experience]] of profiles.entries()) {
  const lines = [name, "Synthetic resume for Rolewise testing", "", "Skills", skills,
    "", "Experience", experience, "", "Education", "Example Technical Institute - Software Systems"];
  const stream = "BT /F1 13 Tf 48 748 Td 22 TL\n"
    + lines.map(line => "(" + line.replace(/[\\()]/g, "\\$&") + ") Tj T*").join("\n") + "\nET\n";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + Buffer.byteLength(stream) + " >>\nstream\n" + stream + "endstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, position) => {
    const offset = Buffer.byteLength(pdf);
    pdf += (position + 1) + " 0 obj\n" + object + "\nendobj\n";
    return offset;
  });
  const crossReference = Buffer.byteLength(pdf);
  pdf += "xref\n0 6\n0000000000 65535 f \n"
    + offsets.map(offset => String(offset).padStart(10, "0") + " 00000 n \n").join("")
    + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + crossReference + "\n%%EOF\n";
  const filename = String(index + 1).padStart(2, "0") + "-" + name.toLowerCase().replaceAll(" ", "-") + ".pdf";
  writeFileSync(new URL(filename, directory), pdf, { flag: "wx" });
}
