export interface Project {
  id: string;
  name: string;
  description: string;
  type: 'detection' | 'segmentation' | 'classification';
  createdAt: string;
  updatedAt: string;
  imageCount: number;
  annotationCount: number;
  classCount: number;
  completionProgress: number;
}
