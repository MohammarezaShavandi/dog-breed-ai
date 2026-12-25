/** Mirrors backend/app/schemas/prediction.py and ai_model/src/report.py (model_report.json). */

export interface BreedPrediction {
  class_id: number
  breed: string
  confidence: number
}

export interface PredictionResponse {
  success: true
  predicted_breed: string
  confidence: number
  top_predictions: BreedPrediction[]
  low_confidence: boolean
  low_confidence_threshold: number
  inference_time_ms: number
}

export interface ApiErrorBody {
  success: false
  error: { code: string; message: string }
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  model_loaded: boolean
  num_classes?: number | null
  input_size?: number | null
  detail?: string | null
}

export interface BreedListResponse {
  num_classes: number
  breeds: { class_id: number; name: string }[]
}

export interface FlowStep {
  id: string
  label: string
  detail: string
}

export interface ReportModel {
  arch: string
  framework?: string
  pretrained_weights?: string | null
  num_parameters: number
  trainable_parameters_stage1?: number
  trainable_parameters_stage2?: number
  num_classes: number
  dropout?: number
  architecture?: { input: number[]; flow: FlowStep[]; feature_channels?: number; backbone_layers?: number }
}

export interface SplitStats {
  num_images: number
  per_class_min: number
  per_class_max: number
  per_class_mean: number
  per_class_std: number
  per_class_counts: Record<string, number>
}

export interface ReportDataset {
  name: string
  num_classes: number
  source: string
  total_images: number
  removed_exact_duplicates?: number
  splits: Record<'train' | 'val' | 'test', SplitStats>
}

export interface TrainingStage {
  name: string
  epochs_run: number
  epochs_max: number
  learning_rate: number
  trainable_parameters: number
  note: string
}

export interface ReportTraining {
  epochs_configured: number
  epochs_run: number
  best_epoch: number
  best_val_accuracy: number
  early_stopped: boolean
  batch_size: number
  optimizer: string
  loss: string
  seed: number
  scheduler?: string
  early_stopping?: string
  checkpoint?: string
  split?: string
  device?: string
  duration_seconds?: number
  duration_note?: string
  limit_batches?: number | null
  stages?: TrainingStage[]
  learning_rate?: number | Record<string, number>
  [key: string]: unknown
}

export interface History {
  train_loss: number[]
  val_loss: number[]
  train_acc: number[]
  val_acc: number[]
  lr?: number[]
  stage?: number[]
}

export interface PerClass {
  class_id: number
  breed: string
  precision: number
  recall: number
  f1: number
  support: number
}

export interface Evaluation {
  num_samples: number
  num_classes: number
  accuracy: number
  top3_accuracy?: number
  top5_accuracy?: number
  macro_precision: number
  macro_recall: number
  macro_f1: number
  weighted_precision: number
  weighted_recall: number
  weighted_f1: number
  per_class: PerClass[]
  most_confused: { true: string; predicted: string; count: number }[]
  loss_recomputed?: number
  mean_top1_confidence?: number
  matches_notebook?: { notebook_accuracy: number; recomputed_accuracy: number; difference_in_images: number; consistent: boolean }
}

export interface NotebookReported {
  source: string
  final_test_accuracy: number
  final_test_loss: number
  stage1_test_accuracy: number
  num_samples: number
  macro_precision: number
  macro_recall: number
  macro_f1: number
}

export interface DatasetAudit {
  method: string
  files_hashed: number
  redundant_files_in_dataset: number
  test_images: number
  test_images_with_copy_in_train_or_val: number
  test_accuracy_all: number
  test_images_excluding_duplicates: number
  test_accuracy_excluding_duplicates: number | null
}

export interface Benchmark {
  size_mb: number
  mean_ms: number
  p50_ms: number
  p95_ms: number
  scope: string
  hardware?: { cpu_count?: number | null; processor?: string; platform?: string }
}

export interface ModelReport {
  schema_version: number
  status: 'untrained' | 'partial' | 'complete'
  generated_at: string
  warnings: string[]
  missing: string[]
  model: ReportModel | null
  dataset: ReportDataset | null
  preprocessing: Record<string, string | number | null> | null
  augmentation: Record<string, Record<string, unknown>> | null
  training: ReportTraining | null
  environment: Record<string, string | null> | null
  history: History | null
  evaluation: Evaluation | null
  reported_in_notebook: NotebookReported | null
  dataset_audit: DatasetAudit | null
  inference: { benchmark: Benchmark | null; export: Record<string, unknown> | null } | null
  plots: Record<string, string>
}
