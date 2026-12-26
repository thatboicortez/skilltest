export const FREE_BACKS = ['rhombus', 'hats', 'suits', 'collar'] as const;
export const PAID_BACKS = ['black', 'stripes', 'line', 'spiral', 'harlequin'] as const;

export type FreeBack = (typeof FREE_BACKS)[number];
export type PaidBack = (typeof PAID_BACKS)[number];
export type BackKind = FreeBack | PaidBack;
