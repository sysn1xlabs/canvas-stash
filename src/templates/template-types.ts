export interface TemplateRecord {
  id: string;
  name: string;
  category: string;
  content: string;
  description?: string;
  builtIn?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateStoreData {
  schemaVersion: number;
  templates: TemplateRecord[];
}

export interface TemplateInput {
  name: string;
  category?: string;
  content: string;
  description?: string;
}

export interface TemplateContext {
  title?: string;
  selection?: string;
  clipboard?: string;
  now?: Date;
}

export const TEMPLATE_SCHEMA_VERSION = 1;
