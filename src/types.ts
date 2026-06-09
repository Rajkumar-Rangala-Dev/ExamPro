export type ExamType = "Group 1" | "Group 2" | "Group 3";
export type Language = "English" | "Telugu";

export interface Topic {
  id: string;
  title: string;
  description: string;
  category: string;
  language?: Language;
  examTypes: ExamType[];
  videoUrl?: string; 
  infographicUrls?: string[];
  flashcards?: { front: string; back: string }[];
  studyMaterials?: { name: string; url: string }[];
  hasDocumentary: boolean;
  hasInfographic: boolean;
  hasMindMap: boolean;
  hasFlashcards?: boolean;
  updatedAt?: any;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MockTest {
  id: string;
  topicId: string;
  examType: ExamType;
  questions: Question[];
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface NewsItem {
  title: string;
  date: string;
  summary: string;
  category: string;
}
