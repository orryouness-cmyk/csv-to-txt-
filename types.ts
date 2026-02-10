
export interface ColumnMapping {
  code: number;
  nom: number;
  cle: number;
  type: number;
  prix: number;
  section: number;
}

export interface Config {
  inputPath: string;
  outputPath: string;
  checkInterval: number;
  formatType: 'Fixed-Width' | 'CSV' | 'Custom';
  mapping: ColumnMapping;
  skipHeader: boolean;
  separator: string;
  priceWithComma: boolean;
}

export interface ProcessingResult {
  originalData: string;
  formattedText: string;
  timestamp: string;
}

export enum AppStep {
  CONFIGURE = 'configure',
  PREVIEW = 'preview',
  DEPLOY = 'deploy'
}
