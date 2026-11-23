import ExcelJS from 'exceljs';
import path from 'path';
const uploadedDir = "C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded";
const previousPath = path.join(uploadedDir, "media_1793825488377_96d63b64.xlsx");
const dotacionPath = path.join(uploadedDir, "media_1793825130470_a83d185a.xlsx");
const asistenciaPath = path.join(uploadedDir, "media_1793825130470_319bb6f7.xlsx");
async function info(file){
 const wb = new ExcelJS.Workbook();
 await wb.xlsx.readFile(file);
 console.log('File:', file);
 console.log('Sheets:', wb.worksheets.map(ws=>({name:ws.name, rows:ws.rowCount})));
}
(async()=>{await info(previousPath);await info(dotacionPath);await info(asistenciaPath);})();
