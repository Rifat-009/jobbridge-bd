export interface DistrictInfo {
  name: string;
  bn: string;
  lat: number;
  lng: number;
}

export interface DivisionInfo {
  name: string;
  bn: string;
  lat: number;
  lng: number;
  districts: DistrictInfo[];
}

export const BANGLADESH_DIVISIONS: DivisionInfo[] = [
  {
    name: 'Dhaka',
    bn: 'ঢাকা',
    lat: 23.8103,
    lng: 90.4125,
    districts: [
      { name: 'Dhaka', bn: 'ঢাকা', lat: 23.8103, lng: 90.4125 },
      { name: 'Faridpur', bn: 'ফরিদপুর', lat: 23.6071, lng: 89.8429 },
      { name: 'Gazipur', bn: 'গাজীপুর', lat: 23.9999, lng: 90.4203 },
      { name: 'Gopalganj', bn: 'গোপালগঞ্জ', lat: 23.0051, lng: 89.8266 },
      { name: 'Kishoreganj', bn: 'কিশোরগঞ্জ', lat: 24.4449, lng: 90.7766 },
      { name: 'Madaripur', bn: 'মাদারীপুর', lat: 23.1641, lng: 90.1897 },
      { name: 'Manikganj', bn: 'মানিকগঞ্জ', lat: 23.8644, lng: 90.0047 },
      { name: 'Munshiganj', bn: 'মুন্সীগঞ্জ', lat: 23.5422, lng: 90.5305 },
      { name: 'Narayanganj', bn: 'নারায়ণগঞ্জ', lat: 23.6238, lng: 90.5000 },
      { name: 'Narsingdi', bn: 'নরসিংদী', lat: 23.9322, lng: 90.7151 },
      { name: 'Rajbari', bn: 'রাজবাড়ী', lat: 23.7574, lng: 89.6445 },
      { name: 'Shariatpur', bn: 'শরীয়তপুর', lat: 23.2423, lng: 90.4348 },
      { name: 'Tangail', bn: 'টাঙ্গাইল', lat: 24.2513, lng: 89.9167 },
    ],
  },
  {
    name: 'Chattogram',
    bn: 'চট্টগ্রাম',
    lat: 22.3569,
    lng: 91.7832,
    districts: [
      { name: 'Bandarban', bn: 'বান্দরবান', lat: 22.1953, lng: 92.2184 },
      { name: 'Brahmanbaria', bn: 'ব্রাহ্মণবাড়িয়া', lat: 23.9571, lng: 91.1119 },
      { name: 'Chandpur', bn: 'চাঁদপুর', lat: 23.2333, lng: 90.6713 },
      { name: 'Chattogram', bn: 'চট্টগ্রাম', lat: 22.3569, lng: 91.7832 },
      { name: 'Cumilla', bn: 'কুমিল্লা', lat: 23.4607, lng: 91.1809 },
      { name: "Cox's Bazar", bn: 'কক্সবাজার', lat: 21.4272, lng: 92.0058 },
      { name: 'Feni', bn: 'ফেনী', lat: 23.0159, lng: 91.3976 },
      { name: 'Khagrachhari', bn: 'খাগড়াছড়ি', lat: 23.1193, lng: 91.9847 },
      { name: 'Lakshmipur', bn: 'লক্ষ্মীপুর', lat: 22.9425, lng: 90.8412 },
      { name: 'Noakhali', bn: 'নোয়াখালী', lat: 22.8696, lng: 91.0994 },
      { name: 'Rangamati', bn: 'রাঙ্গামাটি', lat: 22.7324, lng: 92.2985 },
    ],
  },
  {
    name: 'Rajshahi',
    bn: 'রাজশাহী',
    lat: 24.3745,
    lng: 88.6042,
    districts: [
      { name: 'Bogura', bn: 'বগুড়া', lat: 24.8465, lng: 89.3773 },
      { name: 'Joypurhat', bn: 'জয়পুরহাট', lat: 25.0968, lng: 89.0227 },
      { name: 'Naogaon', bn: 'নওগাঁ', lat: 24.7936, lng: 88.9318 },
      { name: 'Natore', bn: 'নাটোর', lat: 24.4206, lng: 89.0006 },
      { name: 'Chapainawabganj', bn: 'চাঁপাইনবাবগঞ্জ', lat: 24.5965, lng: 88.2775 },
      { name: 'Pabna', bn: 'পাবনা', lat: 24.0064, lng: 89.2372 },
      { name: 'Rajshahi', bn: 'রাজশাহী', lat: 24.3745, lng: 88.6042 },
      { name: 'Sirajganj', bn: 'সিরাজগঞ্জ', lat: 24.4534, lng: 89.7007 },
    ],
  },
  {
    name: 'Khulna',
    bn: 'খুলনা',
    lat: 22.8456,
    lng: 89.5403,
    districts: [
      { name: 'Bagerhat', bn: 'বাগেরহাট', lat: 22.6516, lng: 89.7859 },
      { name: 'Chuadanga', bn: 'চুয়াডাঙ্গা', lat: 23.6402, lng: 88.8418 },
      { name: 'Jashore', bn: 'যশোর', lat: 23.1664, lng: 89.2081 },
      { name: 'Jhenaidah', bn: 'ঝিনাইদহ', lat: 23.5448, lng: 89.1539 },
      { name: 'Khulna', bn: 'খুলনা', lat: 22.8456, lng: 89.5403 },
      { name: 'Kushtia', bn: 'কুষ্টিয়া', lat: 23.9013, lng: 89.1205 },
      { name: 'Magura', bn: 'মাগুরা', lat: 23.4873, lng: 89.4199 },
      { name: 'Meherpur', bn: 'মেহেরপুর', lat: 23.7622, lng: 88.6318 },
      { name: 'Narail', bn: 'নড়াইল', lat: 23.1725, lng: 89.5127 },
      { name: 'Satkhira', bn: 'সাতক্ষীরা', lat: 22.7185, lng: 89.0705 },
    ],
  },
  {
    name: 'Barishal',
    bn: 'বরিশাল',
    lat: 22.701,
    lng: 90.3535,
    districts: [
      { name: 'Barguna', bn: 'বরগুনা', lat: 22.0953, lng: 90.1121 },
      { name: 'Barishal', bn: 'বরিশাল', lat: 22.701, lng: 90.3535 },
      { name: 'Bhola', bn: 'ভোলা', lat: 22.6859, lng: 90.6482 },
      { name: 'Jhalokati', bn: 'ঝালকাঠি', lat: 22.6406, lng: 90.1987 },
      { name: 'Patuakhali', bn: 'পটুয়াখালী', lat: 22.3596, lng: 90.3299 },
      { name: 'Pirojpur', bn: 'পিরোজপুর', lat: 22.5841, lng: 89.9720 },
    ],
  },
  {
    name: 'Sylhet',
    bn: 'সিলেট',
    lat: 24.8949,
    lng: 91.8687,
    districts: [
      { name: 'Habiganj', bn: 'হবিগঞ্জ', lat: 24.3749, lng: 91.4155 },
      { name: 'Moulvibazar', bn: 'মৌলভীবাজার', lat: 24.4829, lng: 91.7774 },
      { name: 'Sunamganj', bn: 'সুনামগঞ্জ', lat: 25.0658, lng: 91.3950 },
      { name: 'Sylhet', bn: 'সিলেট', lat: 24.8949, lng: 91.8687 },
    ],
  },
  {
    name: 'Rangpur',
    bn: 'রংপুর',
    lat: 25.7439,
    lng: 89.2752,
    districts: [
      { name: 'Dinajpur', bn: 'দিনাজপুর', lat: 25.6279, lng: 88.6332 },
      { name: 'Gaibandha', bn: 'গাইবান্ধা', lat: 25.3288, lng: 89.5281 },
      { name: 'Kurigram', bn: 'কুড়িগ্রাম', lat: 25.8054, lng: 89.6362 },
      { name: 'Lalmonirhat', bn: 'লালমনিরহাট', lat: 25.9923, lng: 89.2847 },
      { name: 'Nilphamari', bn: 'নীলফামারী', lat: 25.9318, lng: 88.8560 },
      { name: 'Panchagarh', bn: 'পঞ্চগড়', lat: 26.3411, lng: 88.5542 },
      { name: 'Rangpur', bn: 'রংপুর', lat: 25.7439, lng: 89.2752 },
      { name: 'Thakurgaon', bn: 'ঠাকুরগাঁও', lat: 26.0337, lng: 88.4617 },
    ],
  },
  {
    name: 'Mymensingh',
    bn: 'ময়মনসিংহ',
    lat: 24.7471,
    lng: 90.4203,
    districts: [
      { name: 'Jamalpur', bn: 'জামালপুর', lat: 24.9375, lng: 89.9378 },
      { name: 'Mymensingh', bn: 'ময়মনসিংহ', lat: 24.7471, lng: 90.4203 },
      { name: 'Netrokona', bn: 'নেত্রকোণা', lat: 24.8709, lng: 90.7279 },
      { name: 'Sherpur', bn: 'শেরপুর', lat: 25.0205, lng: 90.0153 },
    ],
  },
];

export const EDUCATION_LEVELS = [
  'SSC',
  'HSC',
  'Diploma',
  "Bachelor's",
  'Honours',
  "Master's",
  'MPhil',
  'PhD',
  'Other',
] as const;

export const ALL_DISTRICTS: (DistrictInfo & { division: string })[] = BANGLADESH_DIVISIONS.flatMap(
  (div) => div.districts.map((dist) => ({ ...dist, division: div.name }))
);

export function getDistrictsByDivision(division: string): DistrictInfo[] {
  const found = BANGLADESH_DIVISIONS.find((d) => d.name === division);
  return found ? found.districts : ALL_DISTRICTS;
}
