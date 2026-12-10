export interface PageBlocksConfig {
  showPremiere: boolean;
  showLiveCountdown: boolean;
  showPlatformLinks: boolean;
  showCommentFloat: boolean;
}

export interface RawPageBlocks {
  showPremiere?: boolean;
  showLiveCountdown?: boolean;
  showPlatformLinks?: boolean;
  showCommentFloat?: boolean;
}

export const PAGE_BLOCKS_GROQ = `blocks {
  showPremiere,
  showLiveCountdown,
  showPlatformLinks,
  showCommentFloat
}`;

export function resolvePageBlocks(
  raw: RawPageBlocks | null | undefined,
  defaults: PageBlocksConfig
): PageBlocksConfig {
  return {
    showPremiere: typeof raw?.showPremiere === 'boolean' ? raw.showPremiere : defaults.showPremiere,
    showLiveCountdown: typeof raw?.showLiveCountdown === 'boolean' ? raw.showLiveCountdown : defaults.showLiveCountdown,
    showPlatformLinks: typeof raw?.showPlatformLinks === 'boolean' ? raw.showPlatformLinks : defaults.showPlatformLinks,
    showCommentFloat: typeof raw?.showCommentFloat === 'boolean' ? raw.showCommentFloat : defaults.showCommentFloat,
  };
}
