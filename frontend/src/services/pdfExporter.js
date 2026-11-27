import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { generateCropSchedule } from "./scheduleGenerator";

/**
 * Download a PDF Cultivation Schedule for a given farmer and crop
 * @param {object} params Parameter object containing user profile, crop, and farm details
 */
export function downloadCropSchedulePDF({
  farmerName = "Valued Farmer",
  mobile = "N/A",
  cropName = "Paddy",
  soilType = "Alluvial",
  season = "Kharif",
  state = "Telangana",
  district = "Hyderabad",
  landSize = 1,
  startDate = new Date()
}) {
  const schedule = generateCropSchedule(cropName, startDate, landSize, state);
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  // Color Palette
  const primaryGreen = [15, 61, 30]; // #0F3D1E
  const accentTeal = [13, 148, 136]; // #0D9488
  const textDark = [30, 41, 59]; // #1E293B
  const bgLight = [240, 253, 244]; // #F0FDF4

  // --- HEADER BANNER ---
  doc.setFillColor(...primaryGreen);
  doc.rect(0, 0, 210, 38, "F");

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("SmartAgriculture", 14, 16);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Precision Farming Advisory & Crop Cultivation Calendar", 14, 23);

  // Issued Date Badge
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 155, 16);
  doc.text(`Season: ${season}`, 155, 23);

  // --- FARMER & FIELD PROFILE CARD ---
  doc.setFillColor(...bgLight);
  doc.roundedRect(14, 44, 182, 28, 3, 3, "F");
  doc.setDrawColor(209, 250, 229);
  doc.roundedRect(14, 44, 182, 28, 3, 3, "S");

  doc.setTextColor(...primaryGreen);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Farmer & Field Profile", 18, 51);

  doc.setTextColor(...textDark);
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "normal");

  // Row 1
  doc.text(`Farmer Name: ${farmerName}`, 18, 58);
  doc.text(`Mobile: ${mobile}`, 80, 58);
  doc.text(`Land Size: ${landSize} Acre(s)`, 140, 58);

  // Row 2
  doc.text(`Crop: ${schedule.cropName.toUpperCase()}`, 18, 65);
  doc.text(`Location: ${district}, ${state}`, 80, 65);
  doc.text(`Soil Type: ${soilType}`, 140, 65);

  // --- CULTIVATION TIMELINE SUMMARY BANNER ---
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...primaryGreen);
  doc.text("Cultivation Period Overview:", 14, 80);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textDark);
  doc.text(`• Total Duration: ${schedule.durationDays} Days  |  • Start Date: ${schedule.startDateFormatted}  |  • Estimated Harvest: ${schedule.harvestDateFormatted}`, 14, 86);

  // --- STAGE-BY-STAGE SCHEDULE TABLE ---
  const tableData = schedule.phases.map((phase, idx) => [
    `Phase ${idx + 1}\n(Days ${phase.dayStart}-${phase.dayEnd})`,
    `${phase.dateRangeLabel}\n${phase.title}`,
    `${phase.description}\n\n💧 Irrigation: ${phase.irrigation}\n🌱 Fertilizer: ${phase.fertilizer}\n🛡️ Pest Advisory: ${phase.pestControl}`
  ]);

  autoTable(doc, {
    startY: 92,
    head: [["Timeline", "Phase & Target Dates", "Detailed Farming Action Plan"]],
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: primaryGreen,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 10
    },
    columnStyles: {
      0: { cellWidth: 32, fontStyle: "bold", fontSize: 9 },
      1: { cellWidth: 50, fontStyle: "bold", fontSize: 9 },
      2: { cellWidth: 100, fontSize: 8.5 }
    },
    styles: {
      cellPadding: 3.5,
      overflow: "linebreak",
      valign: "top"
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  // --- FOOTER ---
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 280, 196, 280);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("SmartAgriculture Precision Advisory System — Generated based on ICAR/KVK Recommended Agromet Guidelines.", 14, 285);
    doc.text(`Page ${i} of ${pageCount}`, 180, 285);
  }

  // Trigger download
  const safeFilename = `SmartAgri_Schedule_${schedule.cropName.replace(/\s+/g, "_")}_${farmerName.replace(/\s+/g, "_")}.pdf`;
  doc.save(safeFilename);
}
