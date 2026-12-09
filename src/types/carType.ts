export type CarPrintStatus = "Y" | "N";

export type LookupOption = {
  id: number;
  name: string;
  description?: string;
};

export interface CarModelOption {
  brand: string;
  model: string;
}

export interface CarOptionsPayload {
  accounts: LookupOption[];
  provinces: string[];
  brands: string[];
  models: CarModelOption[];
  types: string[];
}

export interface CarLicenseRow {
  car_license_id: number;
  car_license: string;
  car_province: string | null;
  car_brand: string | null;
  car_model: string | null;
  car_color: string | null;
  car_type: string | null;
  print_status: string | null;
  ac_id: number | null;
  owner_name?: string | null;
  dep_name?: string | null;
}

export interface CarFormValues {
  car_license: string;
  car_province: string;
  car_brand: string;
  car_model: string;
  car_color: string;
  car_type: string;
  print_status: CarPrintStatus;
  ac_id: string;
}

export interface CarFormData {
  car_license: string;
  car_province: string | null;
  car_brand: string | null;
  car_model: string | null;
  car_color: string | null;
  car_type: string | null;
  print_status: CarPrintStatus;
  ac_id: number | null;
}

// ======================================================
// MASTER DATA (77 จังหวัด / ยี่ห้อ / รุ่น / ประเภทรถ)
// ======================================================

export const THAI_PROVINCES: readonly string[] = [
  "กรุงเทพมหานคร",
  "กระบี่",
  "กาญจนบุรี",
  "กาฬสินธุ์",
  "กำแพงเพชร",
  "ขอนแก่น",
  "จันทบุรี",
  "ฉะเชิงเทรา",
  "ชลบุรี",
  "ชัยนาท",
  "ชัยภูมิ",
  "ชุมพร",
  "เชียงราย",
  "เชียงใหม่",
  "ตรัง",
  "ตราด",
  "ตาก",
  "นครนายก",
  "นครปฐม",
  "นครพนม",
  "นครราชสีมา",
  "นครศรีธรรมราช",
  "นครสวรรค์",
  "นนทบุรี",
  "นราธิวาส",
  "น่าน",
  "บึงกาฬ",
  "บุรีรัมย์",
  "ปทุมธานี",
  "ประจวบคีรีขันธ์",
  "ปราจีนบุรี",
  "ปัตตานี",
  "พระนครศรีอยุธยา",
  "พะเยา",
  "พังงา",
  "พัทลุง",
  "พิจิตร",
  "พิษณุโลก",
  "เพชรบุรี",
  "เพชรบูรณ์",
  "แพร่",
  "ภูเก็ต",
  "มหาสารคาม",
  "มุกดาหาร",
  "แม่ฮ่องสอน",
  "ยโสธร",
  "ยะลา",
  "ร้อยเอ็ด",
  "ระนอง",
  "ระยอง",
  "ราชบุรี",
  "ลพบุรี",
  "ลำปาง",
  "ลำพูน",
  "เลย",
  "ศรีสะเกษ",
  "สกลนคร",
  "สงขลา",
  "สตูล",
  "สมุทรปราการ",
  "สมุทรสงคราม",
  "สมุทรสาคร",
  "สระแก้ว",
  "สระบุรี",
  "สิงห์บุรี",
  "สุโขทัย",
  "สุพรรณบุรี",
  "สุราษฎร์ธานี",
  "สุรินทร์",
  "หนองคาย",
  "หนองบัวลำภู",
  "อ่างทอง",
  "อำนาจเจริญ",
  "อุดรธานี",
  "อุตรดิตถ์",
  "อุทัยธานี",
  "อุบลราชธานี",
];

export const DEFAULT_BRAND_MODELS: Record<string, readonly string[]> = {
  Toyota: [
    "Yaris",
    "Yaris Ativ",
    "Yaris Cross",
    "Vios",
    "Altis",
    "Camry",
    "Hilux Revo",
    "Hilux Vigo",
    "Hilux Champ",
    "Fortuner",
    "Innova",
    "Commuter",
    "Veloz",
    "Corolla Cross",
    "C-HR",
  ],
  Honda: [
    "City",
    "City Hatchback",
    "Civic",
    "Accord",
    "Jazz",
    "Brio",
    "HR-V",
    "CR-V",
    "BR-V",
    "WR-V",
    "Wave 110i",
    "Wave 125i",
    "PCX 160",
    "Click 125i",
    "Click 160",
    "Scoopy",
    "Forza 350",
    "ADV 160",
    "CBR150R",
  ],
  ISUZU: [
    "D-MAX",
    "D-MAX Spark",
    "D-MAX Spacecab",
    "D-MAX Cab4",
    "D-MAX Hi-Lander",
    "D-MAX V-Cross",
    "MU-X",
    "MU-7",
  ],
  Mitsubishi: [
    "Triton",
    "Pajero Sport",
    "Attrage",
    "Mirage",
    "Xpander",
    "Xpander Cross",
    "Xforce",
  ],
  Mazda: ["Mazda 2", "Mazda 3", "CX-3", "CX-30", "CX-5", "CX-8", "BT-50"],
  Nissan: [
    "Almera",
    "March",
    "Note",
    "Navara",
    "Kicks",
    "Terra",
    "Teana",
    "Sylphy",
  ],
  Ford: ["Ranger", "Ranger Raptor", "Everest", "Fiesta", "Focus", "EcoSport"],
  MG: ["ZS", "VS HEV", "HS", "MG3", "MG5", "EP", "MG4", "Extender"],
  Chevrolet: ["Colorado", "Trailblazer", "Captiva", "Cruze", "Sonic"],
  Suzuki: ["Swift", "Ciaz", "Celerio", "Ertiga", "XL7", "Carry"],
  YAMAHA: [
    "Fino",
    "Grand Filano",
    "NMAX",
    "XMAX",
    "Spark 115i",
    "Finn",
    "Aerox",
    "GT125",
    "Fazzio",
  ],
  BYD: ["Atto 3", "Dolphin", "Seal", "M6", "Sealion 6"],
  GWM: ["Haval H6", "Haval Jolion", "ORA Good Cat", "Tank 300"],
  NETA: ["NETA V", "NETA V-II", "NETA X"],
  Vespa: ["Sprint 150", "Primavera 150", "LX 125", "GTS 300"],
};

export const COMMON_CAR_TYPES: readonly string[] = [
  "รถเก๋ง",
  "รถกระบะ",
  "รถกระบะ 4 ประตู",
  "รถอเนกประสงค์ (SUV)",
  "รถอเนกประสงค์ (PPV)",
  "รถ 7 ที่นั่ง",
  "รถจักรยานยนต์",
  "รถตู้",
];

export const DEFAULT_CAR_BRANDS: string[] = Object.keys(
  DEFAULT_BRAND_MODELS,
).sort((a, b) => a.localeCompare(b, "en"));

export const DEFAULT_CAR_MODELS: CarModelOption[] = Object.entries(
  DEFAULT_BRAND_MODELS,
).flatMap(([brand, models]) => models.map((model) => ({ brand, model })));

export const INITIAL_CAR_FORM: CarFormValues = {
  car_license: "",
  car_province: "กาฬสินธุ์",
  car_brand: "",
  car_model: "",
  car_color: "",
  car_type: "",
  print_status: "N",
  ac_id: "",
};

export const INITIAL_CAR_OPTIONS: CarOptionsPayload = {
  accounts: [],
  provinces: [...THAI_PROVINCES],
  brands: DEFAULT_CAR_BRANDS,
  models: DEFAULT_CAR_MODELS,
  types: [...COMMON_CAR_TYPES],
};

export const CARS_PAGE_SIZES = [10, 20, 50, 100] as const;
