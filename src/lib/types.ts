export interface ChatMessage {
  id: string;
  name: string;
  body: string;
  channel: string;
  created_at: string;
}

export interface AnimeEntry {
  id: string;
  title: string;
  genre: string;
  hype: number;
  poster_url: string | null;
}

export interface ScoreEntry {
  id: string;
  name: string;
  score: number;
  created_at: string;
}
