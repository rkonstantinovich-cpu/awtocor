
export interface CarDetails {
  make: string;
  model: string;
  year: string;
  price: string;
  priceValue: number;
  originalCurrency: string;
  mileage: string;
  engine: string;
  engineVolumeCm3: number;
  enginePowerHp: number;
  transmission: string;
  color: string;
  description: string;
  manufactureDate?: string;
}

export interface CalculationResult {
  exchangeRate: number;
  priceInRub: number;
  customsDutyRub: number;
  utilizationFeeRub: number;
  totalRub: number;
  details: string;
}

export interface GeneratedPost {
  text: string;
  imageUrl?: string;
  calc?: CalculationResult;
}

export interface AppState {
  isLoading: boolean;
  status: string;
  url: string;
  carData: CarDetails | null;
  post: GeneratedPost | null;
  error: string | null;
}
