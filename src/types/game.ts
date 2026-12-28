export type Character = {
  name: string;
  gender: 'male' | 'female' | 'nonbinary';
  birthplace: string;
  birthYear: number;
  age: number;
  location: string;
  occupation: string;
  health: number; // 0-5
  money: number; // 0-5
  happiness: number; // 0-5
  personality: string[];
  skills: string[];
}

export type GameView = 'title' | 'create' | 'game' | 'summary';
