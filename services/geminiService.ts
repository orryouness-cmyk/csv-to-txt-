
import * as XLSX from 'xlsx';
import { ColumnMapping } from '../types';

/**
 * دالة تنسيق القيم الرقمية (السعر)
 */
const fmtNumeric = (val: any, withComma: boolean): string => {
  let s = (val === undefined || val === null) ? "" : String(val).trim();
  const cleanVal = s.replace(/[^\d.,]/g, '').replace(',', '.');
  const num = parseFloat(cleanVal);
  
  if (!isNaN(num)) {
    if (withComma) {
      // مع فاصلة (10.50 -> 10,50)
      return num.toFixed(2).replace('.', ',');
    } else {
      // بدون فاصلة (10.50 -> 1050)
      return num.toFixed(2).replace('.', '');
    }
  }
  return withComma ? "0,00" : "000";
};

const fmtText = (val: any): string => {
  let s = (val === undefined || val === null) ? "" : String(val).trim();
  if (s.endsWith('.0')) {
    s = s.slice(0, -2);
  }
  return s;
};

/**
 * تحويل النوع بناءً على القيمة الأصلية:
 * إذا كانت "pcs" تصبح "N"
 * في أي حالة أخرى تصبح "P"
 */
const formatTypeField = (val: any): string => {
  const s = String(val || '').trim().toLowerCase();
  return s === 'pcs' ? 'N' : 'P';
};

/**
 * تنسيق خانة القسم:
 * إذا كانت فارغة أو "Default section" تصبح "5"
 */
const formatSectionField = (val: any): string => {
  const s = String(val || '').trim();
  if (!s || s.toLowerCase() === 'default section') {
    return "5";
  }
  return s;
};

export const getFileRows = async (file: File): Promise<any[][]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result;
        const workbook = XLSX.read(content, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsBinaryString(file);
  });
};

/**
 * توليد المعاينة بالترتيب المطلوب
 */
export const generatePreviewFromRows = (
  rows: any[][], 
  mapping: ColumnMapping, 
  skipHeader: boolean, 
  separator: string,
  priceWithComma: boolean
): string => {
  if (rows.length === 0) return "";
  
  let output = ""; 
  const dataRows = skipHeader ? rows.slice(1) : rows;

  dataRows.forEach((row) => {
    if (row && row.length > 0) {
      const parts = [
        fmtText(row[mapping.code]),
        fmtText(row[mapping.nom]),
        fmtText(row[mapping.cle]),
        formatTypeField(row[mapping.type]),
        fmtNumeric(row[mapping.prix], priceWithComma),
        formatSectionField(row[mapping.section])
      ];
      
      output += parts.join(separator) + "\n";
    }
  });
  return output;
};

export const generatePythonScript = (
  inputPath: string, 
  outputPath: string, 
  interval: number, 
  mapping: ColumnMapping, 
  skipHeader: boolean, 
  separator: string,
  priceWithComma: boolean
): string => {
  return `import os
import time
import logging
import pandas as pd
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

# Logging setup
logging.basicConfig(filename='service_converter.log', level=logging.INFO, format='%(asctime)s - %(message)s')

INPUT_DIR = r"${inputPath}"
OUTPUT_DIR = r"${outputPath}"
SEP = "${separator}"

def fmt_numeric(val, with_comma):
    s = str(val).strip() if not pd.isna(val) else ""
    try:
        clean_s = "".join(c for c in s if c.isdigit() or c in '.,')
        num = float(clean_s.replace(',', '.'))
        if with_comma:
            return f"{num:.2f}".replace('.', ',')
        else:
            return f"{num:.2f}".replace('.', '')
    except:
        return "0,00" if with_comma else "000"

def format_type(val):
    s = str(val).strip().lower() if not pd.isna(val) else ""
    return "N" if s == 'pcs' else "P"

def format_section(val):
    s = str(val).strip() if not pd.isna(val) else ""
    if not s or s.lower() == 'default section':
        return "5"
    return s

class ExcelWatcher(FileSystemEventHandler):
    def on_created(self, event):
        self._check_file(event)
    def on_modified(self, event):
        self._check_file(event)

    def _check_file(self, event):
        if not event.is_directory:
            ext = event.src_path.lower().split('.')[-1]
            if ext in ['xlsx', 'xls', 'csv']:
                time.sleep(2)
                self.process_excel(event.src_path)

    def process_excel(self, file_path):
        try:
            filename = os.path.basename(file_path).rsplit('.', 1)[0]
            ext = file_path.lower().split('.')[-1]
            
            df = pd.read_csv(file_path, header=None) if ext == 'csv' else pd.read_excel(file_path, header=None)

            if df is None or df.empty: return
            
            data_start = 1 if ${skipHeader ? 'True' : 'False'} else 0
            df_to_process = df.iloc[data_start:]

            out_path = os.path.join(OUTPUT_DIR, f"{filename}.txt")
            with open(out_path, 'w', encoding='utf-8') as f:
                for _, row in df_to_process.iterrows():
                    try:
                        code  = str(row.iloc[${mapping.code}]).strip().replace('.0','') if len(row) > ${mapping.code} and not pd.isna(row.iloc[${mapping.code}]) else ''
                        nom   = str(row.iloc[${mapping.nom}]).strip() if len(row) > ${mapping.nom} and not pd.isna(row.iloc[${mapping.nom}]) else ''
                        cle   = str(row.iloc[${mapping.cle}]).strip().replace('.0','') if len(row) > ${mapping.cle} and not pd.isna(row.iloc[${mapping.cle}]) else ''
                        t_raw = row.iloc[${mapping.type}] if len(row) > ${mapping.type} else ''
                        prix_raw  = row.iloc[${mapping.prix}] if len(row) > ${mapping.prix} else '0'
                        sec_raw = row.iloc[${mapping.section}] if len(row) > ${mapping.section} else ''
                        
                        vtype = format_type(t_raw)
                        vsection = format_section(sec_raw)
                        vprix = fmt_numeric(prix_raw, ${priceWithComma ? 'True' : 'False'})
                        
                        parts = [code, nom, cle, vtype, vprix, vsection]
                        line = SEP.join(parts) + "\\n"
                        f.write(line)
                    except Exception: continue
            logging.info(f"SUCCESS: {filename}.txt generated.")
        except Exception as e:
            logging.error(f"ERROR: {e}")

if __name__ == "__main__":
    for path in [INPUT_DIR, OUTPUT_DIR]:
        if not os.path.exists(path): os.makedirs(path)
    
    observer = Observer()
    observer.schedule(ExcelWatcher(), INPUT_DIR, recursive=False)
    observer.start()
    logging.info(f"Service started (Price Comma: ${priceWithComma})...")
    try:
        while True: time.sleep(${interval})
    except KeyboardInterrupt:
        observer.stop()
    observer.join()
`;
};
