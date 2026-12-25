export type ArchId = 'efficientnet_b0' | 'mobilenet_v2' | 'unknown'

/** Maps the architecture string in the model report ("efficientnet_b0", "EfficientNetB0", "MobileNetV2 ...") to a known explainer. */
export function detectArch(arch: string | null | undefined): ArchId {
  if (!arch) return 'unknown'
  if (/efficientnet[\s_-]*b0/i.test(arch)) return 'efficientnet_b0'
  if (/mobilenet[\s_-]*v2/i.test(arch)) return 'mobilenet_v2'
  return 'unknown'
}

/** Baseline EfficientNet-B0, Table 1 of Tan & Le (2019), for a 224 x 224 input. 16 MBConv blocks in total (1+2+2+3+3+4+1). */
export const EB0_STAGES = [
  { stage: 1, op: 'Conv 3×3', res: '224 × 224', ch: 32, layers: 1 },
  { stage: 2, op: 'MBConv1, 3×3', res: '112 × 112', ch: 16, layers: 1 },
  { stage: 3, op: 'MBConv6, 3×3', res: '112 × 112', ch: 24, layers: 2 },
  { stage: 4, op: 'MBConv6, 5×5', res: '56 × 56', ch: 40, layers: 2 },
  { stage: 5, op: 'MBConv6, 3×3', res: '28 × 28', ch: 80, layers: 3 },
  { stage: 6, op: 'MBConv6, 5×5', res: '28 × 28', ch: 112, layers: 3 },
  { stage: 7, op: 'MBConv6, 5×5', res: '14 × 14', ch: 192, layers: 4 },
  { stage: 8, op: 'MBConv6, 3×3', res: '7 × 7', ch: 320, layers: 1 },
  { stage: 9, op: '', res: '7 × 7', ch: 1280, layers: 1 }, // operator text is localised (arch.stages.head)
] as const

/** Published torchvision ImageNet-1K figures (docs.pytorch.org/vision, models page). Not results on dog breeds. */
export const CANDIDATES = [
  { id: 'mobilenet_v3_large', name: 'MobileNetV3-Large', params: 5.5, flops: 0.22, top1: 74.04, mb: 22 },
  { id: 'efficientnet_b0', name: 'EfficientNet-B0', params: 5.3, flops: 0.39, top1: 77.69, mb: 21 },
  { id: 'efficientnet_b1', name: 'EfficientNet-B1', params: 7.8, flops: 0.69, top1: 78.64, mb: 31 },
  { id: 'resnet50', name: 'ResNet50', params: 25.6, flops: null, top1: 76.13, mb: 102 },
  { id: 'convnext_tiny', name: 'ConvNeXt-Tiny', params: 28.6, flops: 4.46, top1: 82.52, mb: 114 },
  { id: 'vit_b_16', name: 'ViT-B/16', params: 86.6, flops: 17.56, top1: 81.07, mb: 346 },
] as const
