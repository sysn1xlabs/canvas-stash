/**
 * Modular feature boundary definitions separating Free (Community) and
 * future optional Pro capabilities.
 *
 * IMPORTANT: No fake client-side licence checks, payment SDKs, or network calls
 * exist in the Community edition. All currently shipped features remain free.
 */

export type ProductEdition = "community" | "pro";

export type FeatureKey =
  | "quick_copy"
  | "smart_snippets"
  | "clipboard_history"
  | "formatting_toolkit"
  | "template_system"
  | "advanced_canvas_integration"
  | "unlimited_snippets_pro"
  | "cross_vault_snippets_pro"
  | "advanced_batch_workflows_pro"
  | "connector_plus_pro";

export interface FeatureDescriptor {
  key: FeatureKey;
  edition: ProductEdition;
  label: string;
  description: string;
  shipped: boolean;
}

export const FEATURE_CATALOG: Record<FeatureKey, FeatureDescriptor> = {
  quick_copy: {
    key: "quick_copy",
    edition: "community",
    label: "Quick Copy System",
    description: "One-click Markdown, plain text, title, body, URL, wikilink, and multi-card copy.",
    shipped: true,
  },
  smart_snippets: {
    key: "smart_snippets",
    edition: "community",
    label: "Smart Snippets",
    description: "Local reusable snippets with categories, tags, favourites, pinning, search, and JSON import/export.",
    shipped: true,
  },
  clipboard_history: {
    key: "clipboard_history",
    edition: "community",
    label: "Clipboard Manager",
    description: "Opt-in history sidebar for CanvasStash copies with privacy exclusions and pinning.",
    shipped: true,
  },
  formatting_toolkit: {
    key: "formatting_toolkit",
    edition: "community",
    label: "Formatting Toolkit",
    description: "Text/Markdown/JSON transformations, 9 built-in presets, custom presets, and live preview.",
    shipped: true,
  },
  template_system: {
    key: "template_system",
    edition: "community",
    label: "Template System",
    description: "Safe variable templates ({{date}}, {{time}}, {{title}}, {{clipboard}}, {{selection}}).",
    shipped: true,
  },
  advanced_canvas_integration: {
    key: "advanced_canvas_integration",
    edition: "community",
    label: "Advanced Canvas Integration",
    description: "Optional runtime-detected enhancements such as single-node embed wikilink copy.",
    shipped: true,
  },
  unlimited_snippets_pro: {
    key: "unlimited_snippets_pro",
    edition: "pro",
    label: "Extended Snippet Libraries",
    description: "Future Pro tier capability for large multi-library snippet workspaces.",
    shipped: false,
  },
  cross_vault_snippets_pro: {
    key: "cross_vault_snippets_pro",
    edition: "pro",
    label: "Cross-Vault Snippet Sync",
    description: "Future Pro tier capability for syncing snippet libraries across vaults.",
    shipped: false,
  },
  advanced_batch_workflows_pro: {
    key: "advanced_batch_workflows_pro",
    edition: "pro",
    label: "Advanced Batch Workflows",
    description: "Future Pro tier capability for scripted multi-card export pipelines.",
    shipped: false,
  },
  connector_plus_pro: {
    key: "connector_plus_pro",
    edition: "pro",
    label: "Canvas Connector+",
    description: "Deferred post-v1.0.0 backlog candidate (FF-001). Pending feasibility study.",
    shipped: false,
  },
};

export interface FeatureGate {
  readonly edition: ProductEdition;
  isEnabled(feature: FeatureKey): boolean;
}

/**
 * Default Community edition gate: enables every shipped Community feature
 * with zero telemetry, licence keys, or network checks.
 */
export class CommunityFeatureGate implements FeatureGate {
  readonly edition: ProductEdition = "community";

  isEnabled(feature: FeatureKey): boolean {
    const descriptor = FEATURE_CATALOG[feature];
    return descriptor.edition === "community" && descriptor.shipped;
  }
}
