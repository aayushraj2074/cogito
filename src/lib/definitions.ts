export type User = {
  id: string;
  email: string;
  passwordHash: string;
};

export type Entry = {
  id: string;
  userId: string;
  title: string;
  content: string;
  mood: number; // 1-10
  tags: string[];
  createdAt: string;
  updatedAt: string;
};
