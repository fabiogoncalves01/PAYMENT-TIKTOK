export interface Country {
  id: string;
  name: string;
  rpm: number;
}

export interface Account {
  id: string;
  name: string;
  views: {
    [month: string]: {
      [countryId: string]: string;
    };
  };
  fullEmail?: string;
  category?: string;
  musicApproved?: boolean;
  usedDate?: string;
}

export interface InspirationLink {
  id: string;
  url: string;
  status: 'pending' | 'copied';
  ts: string;
}

export interface AccessCredential {
  id: string;
  email: string;
  password?: string;
  category: string;
  musicApproved: boolean;
  usedDate?: string;
}

export interface QuarterlyPayment {
  id: string;
  trimestre: string;
  valor: number;
  pago: boolean;
}

export interface AppState {
  countries: Country[];
  accounts: Account[];
  videoCount: { [id: string]: number };
  videoGoal: { [id: string]: number };
  publishGoal: number;
  accountVideos: { [id: string]: { [month: string]: string } };
  quarterly: QuarterlyPayment[];
  inspirationLinks: InspirationLink[];
  accessCredentials: AccessCredential[];
  categories: string[];
}
