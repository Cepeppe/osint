import { queryAll, queryOne, runMany } from '../db/helpers.js';
import { cache } from '../utils/cache.js';

export interface MilitaryBase {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  type: string;
  branch: string;
  operator: string;
}

// Curated list of major known military bases worldwide
const KNOWN_BASES: Omit<MilitaryBase, 'id'>[] = [
  // United States - Domestic
  { name: 'Pentagon', latitude: 38.8719, longitude: -77.0563, country: 'US', type: 'headquarters', branch: 'DoD', operator: 'US DoD' },
  { name: 'Fort Liberty (Bragg)', latitude: 35.1390, longitude: -79.0064, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Fort Hood', latitude: 31.1349, longitude: -97.7756, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Naval Station Norfolk', latitude: 36.9466, longitude: -76.3013, country: 'US', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Joint Base Pearl Harbor-Hickam', latitude: 21.3469, longitude: -157.9500, country: 'US', type: 'joint base', branch: 'Joint', operator: 'US Military' },
  { name: 'Nellis AFB', latitude: 36.2361, longitude: -115.0342, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Edwards AFB', latitude: 34.9054, longitude: -117.8839, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Camp Pendleton', latitude: 33.3153, longitude: -117.3531, country: 'US', type: 'marine base', branch: 'Marines', operator: 'USMC' },
  { name: 'Fort Campbell', latitude: 36.6625, longitude: -87.4748, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Whiteman AFB', latitude: 38.7312, longitude: -93.5479, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Travis AFB', latitude: 38.2627, longitude: -121.9275, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'JBLM (Joint Base Lewis-McChord)', latitude: 47.0867, longitude: -122.5750, country: 'US', type: 'joint base', branch: 'Joint', operator: 'US Military' },
  { name: 'Fort Benning', latitude: 32.3573, longitude: -84.9491, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Naval Base San Diego', latitude: 32.6839, longitude: -117.1286, country: 'US', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Langley AFB', latitude: 37.0829, longitude: -76.3606, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  // United States - Overseas
  { name: 'Ramstein Air Base', latitude: 49.4369, longitude: 7.6003, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Kadena Air Base', latitude: 26.3516, longitude: 127.7692, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Camp Humphreys', latitude: 36.9630, longitude: 127.0312, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Al Udeid Air Base', latitude: 25.1174, longitude: 51.3150, country: 'US/QA', type: 'air force base', branch: 'Air Force', operator: 'USAF/QAF' },
  { name: 'Naval Support Activity Bahrain', latitude: 26.2361, longitude: 50.6517, country: 'US/BH', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Diego Garcia', latitude: -7.3133, longitude: 72.4111, country: 'US/UK', type: 'naval base', branch: 'Navy', operator: 'US/UK' },
  { name: 'Camp Lemonnier', latitude: 11.5500, longitude: 43.1500, country: 'US/DJ', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Incirlik Air Base', latitude: 37.0021, longitude: 35.4259, country: 'US/TR', type: 'air force base', branch: 'Air Force', operator: 'USAF/TurAF' },
  { name: 'Misawa Air Base', latitude: 40.7032, longitude: 141.3686, country: 'US/JP', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Aviano Air Base', latitude: 46.0319, longitude: 12.5965, country: 'US/IT', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Naval Station Rota', latitude: 36.6414, longitude: -6.3497, country: 'US/ES', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Thule Air Base', latitude: 76.5312, longitude: -68.7031, country: 'US/DK', type: 'air force base', branch: 'Space Force', operator: 'USSF' },
  // Russia
  { name: 'Severomorsk Naval Base', latitude: 69.0731, longitude: 33.4219, country: 'RU', type: 'naval base', branch: 'Navy', operator: 'Northern Fleet' },
  { name: 'Kaliningrad', latitude: 54.7104, longitude: 20.4522, country: 'RU', type: 'military district', branch: 'Joint', operator: 'Baltic Fleet' },
  { name: 'Hmeimim Air Base', latitude: 35.4011, longitude: 35.9486, country: 'RU/SY', type: 'air force base', branch: 'VKS', operator: 'Russian VKS' },
  { name: 'Tartus Naval Base', latitude: 34.8886, longitude: 35.8677, country: 'RU/SY', type: 'naval base', branch: 'Navy', operator: 'Russian Navy' },
  { name: 'Engels Air Base', latitude: 51.4833, longitude: 46.2000, country: 'RU', type: 'air force base', branch: 'VKS', operator: 'Russian VKS' },
  { name: 'Vladivostok Naval Base', latitude: 43.1150, longitude: 131.8855, country: 'RU', type: 'naval base', branch: 'Navy', operator: 'Pacific Fleet' },
  { name: 'Plesetsk Cosmodrome', latitude: 62.9272, longitude: 40.5778, country: 'RU', type: 'space/missile', branch: 'Space Forces', operator: 'VKS' },
  { name: 'Murmansk', latitude: 68.9585, longitude: 33.0827, country: 'RU', type: 'naval base', branch: 'Navy', operator: 'Northern Fleet' },
  // China
  { name: 'Zhanjiang Naval Base', latitude: 21.2000, longitude: 110.3833, country: 'CN', type: 'naval base', branch: 'PLAN', operator: 'PLA Navy' },
  { name: 'Djibouti Support Base (CN)', latitude: 11.5917, longitude: 43.1456, country: 'CN/DJ', type: 'naval base', branch: 'PLAN', operator: 'PLA Navy' },
  { name: 'Yulin Naval Base', latitude: 18.2269, longitude: 109.5644, country: 'CN', type: 'submarine base', branch: 'PLAN', operator: 'PLA Navy' },
  { name: 'Jiuquan Launch Center', latitude: 40.9606, longitude: 100.2914, country: 'CN', type: 'space/missile', branch: 'PLARF', operator: 'PLA' },
  { name: 'Fiery Cross Reef', latitude: 9.5467, longitude: 112.8900, country: 'CN', type: 'island base', branch: 'Joint', operator: 'PLA' },
  { name: 'Mischief Reef', latitude: 9.9017, longitude: 115.5350, country: 'CN', type: 'island base', branch: 'Joint', operator: 'PLA' },
  // United Kingdom
  { name: 'HMNB Portsmouth', latitude: 50.7989, longitude: -1.1089, country: 'UK', type: 'naval base', branch: 'Royal Navy', operator: 'Royal Navy' },
  { name: 'HMNB Clyde (Faslane)', latitude: 56.0658, longitude: -4.8181, country: 'UK', type: 'submarine base', branch: 'Royal Navy', operator: 'Royal Navy' },
  { name: 'RAF Lakenheath', latitude: 52.4093, longitude: 0.5609, country: 'UK/US', type: 'air force base', branch: 'RAF/USAF', operator: 'USAF' },
  { name: 'RAF Brize Norton', latitude: 51.7500, longitude: -1.5836, country: 'UK', type: 'air force base', branch: 'RAF', operator: 'RAF' },
  { name: 'Akrotiri (Cyprus)', latitude: 34.5900, longitude: 32.9879, country: 'UK/CY', type: 'air force base', branch: 'RAF', operator: 'RAF' },
  // France
  { name: 'Toulon Naval Base', latitude: 43.1073, longitude: 5.9328, country: 'FR', type: 'naval base', branch: 'Marine Nationale', operator: 'French Navy' },
  { name: 'BA 125 Istres', latitude: 43.5237, longitude: 4.9236, country: 'FR', type: 'air force base', branch: "Armee de l'Air", operator: 'French Air Force' },
  { name: 'Djibouti (French)', latitude: 11.5472, longitude: 43.1594, country: 'FR/DJ', type: 'military base', branch: 'Joint', operator: 'French Armed Forces' },
  // NATO
  { name: 'NATO HQ Brussels', latitude: 50.8769, longitude: 4.4250, country: 'NATO', type: 'headquarters', branch: 'NATO', operator: 'NATO' },
  { name: 'SHAPE Mons', latitude: 50.5040, longitude: 3.9698, country: 'NATO', type: 'headquarters', branch: 'NATO', operator: 'SACEUR' },
  // Israel
  { name: 'Nevatim Air Base', latitude: 31.2083, longitude: 34.9314, country: 'IL', type: 'air force base', branch: 'IAF', operator: 'Israeli Air Force' },
  { name: 'Ramat David Air Base', latitude: 32.6653, longitude: 35.1794, country: 'IL', type: 'air force base', branch: 'IAF', operator: 'Israeli Air Force' },
  { name: 'Haifa Naval Base', latitude: 32.8186, longitude: 34.9886, country: 'IL', type: 'naval base', branch: 'IN', operator: 'Israeli Navy' },
  // Turkey
  { name: 'Akinci Air Base', latitude: 40.0789, longitude: 32.5664, country: 'TR', type: 'air force base', branch: 'TurAF', operator: 'Turkish Air Force' },
  // India
  { name: 'INS Kadamba (Karwar)', latitude: 14.8067, longitude: 74.1167, country: 'IN', type: 'naval base', branch: 'IN', operator: 'Indian Navy' },
  // Japan
  { name: 'Yokosuka Naval Base', latitude: 35.2836, longitude: 139.6592, country: 'JP/US', type: 'naval base', branch: 'JMSDF/USN', operator: 'JMSDF/US Navy' },
  // South Korea
  { name: 'Osan Air Base', latitude: 37.0906, longitude: 127.0306, country: 'KR/US', type: 'air force base', branch: 'ROKAF/USAF', operator: 'ROKAF/USAF' },
  // Germany
  { name: 'Buchel Air Base', latitude: 50.1739, longitude: 7.0633, country: 'DE', type: 'air force base', branch: 'Luftwaffe', operator: 'German Air Force' },
  // Australia
  { name: 'HMAS Stirling', latitude: -32.2314, longitude: 115.6868, country: 'AU', type: 'naval base', branch: 'RAN', operator: 'Royal Australian Navy' },
  { name: 'Pine Gap', latitude: -23.7990, longitude: 133.7370, country: 'AU/US', type: 'signals intelligence', branch: 'Joint', operator: 'AUS/US' },
  // North Korea
  { name: 'Sohae Launch Station', latitude: 39.6600, longitude: 124.7050, country: 'KP', type: 'space/missile', branch: 'KPAF', operator: 'DPRK' },
  { name: 'Yongbyon Nuclear Complex', latitude: 39.8056, longitude: 125.7553, country: 'KP', type: 'nuclear', branch: 'KPAF', operator: 'DPRK' },
  // Iran
  { name: 'Isfahan Nuclear Facility', latitude: 32.6375, longitude: 51.6850, country: 'IR', type: 'nuclear', branch: 'IRGC', operator: 'AEOI' },
  { name: 'Bandar Abbas Naval Base', latitude: 27.1486, longitude: 56.2300, country: 'IR', type: 'naval base', branch: 'IRIN', operator: 'Iranian Navy' },
  // Ukraine
  { name: 'Sevastopol Naval Base', latitude: 44.6167, longitude: 33.5333, country: 'UA/RU', type: 'naval base', branch: 'Navy', operator: 'Contested' },
  // Saudi Arabia
  { name: 'Prince Sultan Air Base', latitude: 24.0625, longitude: 47.5806, country: 'SA', type: 'air force base', branch: 'RSAF', operator: 'Royal Saudi Air Force' },
  { name: 'King Abdulaziz Naval Base', latitude: 21.4267, longitude: 39.1547, country: 'SA', type: 'naval base', branch: 'RSN', operator: 'Royal Saudi Navy' },
  // Pakistan
  { name: 'Kamra Air Base', latitude: 33.8694, longitude: 72.4017, country: 'PK', type: 'air force base', branch: 'PAF', operator: 'Pakistan Air Force' },
  // Taiwan
  { name: 'Zuoying Naval Base', latitude: 22.6872, longitude: 120.2872, country: 'TW', type: 'naval base', branch: 'ROCN', operator: 'ROC Navy' },
  { name: 'Hualien Air Base', latitude: 24.0264, longitude: 121.6183, country: 'TW', type: 'air force base', branch: 'ROCAF', operator: 'ROC Air Force' },

  // ===== EXPANDED LIST =====

  // United States - Additional Domestic
  { name: 'Fort Stewart', latitude: 31.8691, longitude: -81.6095, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Fort Drum', latitude: 44.0553, longitude: -75.7581, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Fort Riley', latitude: 39.0553, longitude: -96.7878, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Fort Bliss', latitude: 31.8164, longitude: -106.4225, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Fort Carson', latitude: 38.7375, longitude: -104.7886, country: 'US', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'MacDill AFB', latitude: 27.8489, longitude: -82.5212, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF (CENTCOM)' },
  { name: 'Offutt AFB', latitude: 41.1183, longitude: -95.9122, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF (STRATCOM)' },
  { name: 'Peterson SFB', latitude: 38.8095, longitude: -104.7136, country: 'US', type: 'space force base', branch: 'Space Force', operator: 'USSF (NORTHCOM)' },
  { name: 'Barksdale AFB', latitude: 32.5013, longitude: -93.6627, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Minot AFB', latitude: 48.4159, longitude: -101.3581, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF (B-52/ICBM)' },
  { name: 'F.E. Warren AFB', latitude: 41.1453, longitude: -104.8672, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF (ICBM)' },
  { name: 'Malmstrom AFB', latitude: 47.5044, longitude: -111.1828, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF (ICBM)' },
  { name: 'Holloman AFB', latitude: 32.8525, longitude: -106.1067, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Creech AFB', latitude: 36.5822, longitude: -115.6717, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF (MQ-9 Drones)' },
  { name: 'Naval Station Mayport', latitude: 30.3869, longitude: -81.4250, country: 'US', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Naval Base Kitsap', latitude: 47.5650, longitude: -122.6544, country: 'US', type: 'submarine base', branch: 'Navy', operator: 'US Navy (Trident)' },
  { name: 'Kings Bay Naval Sub Base', latitude: 30.7969, longitude: -81.5622, country: 'US', type: 'submarine base', branch: 'Navy', operator: 'US Navy (Trident)' },
  { name: 'NAS Pensacola', latitude: 30.3517, longitude: -87.3167, country: 'US', type: 'naval air station', branch: 'Navy', operator: 'US Navy' },
  { name: 'NAS Jacksonville', latitude: 30.2358, longitude: -81.6808, country: 'US', type: 'naval air station', branch: 'Navy', operator: 'US Navy' },
  { name: 'NAS Whidbey Island', latitude: 48.3517, longitude: -122.6556, country: 'US', type: 'naval air station', branch: 'Navy', operator: 'US Navy' },
  { name: 'Vandenberg SFB', latitude: 34.7420, longitude: -120.5724, country: 'US', type: 'space force base', branch: 'Space Force', operator: 'USSF' },
  { name: 'Cape Canaveral SFS', latitude: 28.4889, longitude: -80.5778, country: 'US', type: 'space force station', branch: 'Space Force', operator: 'USSF' },
  { name: 'Schriever SFB', latitude: 38.8059, longitude: -104.5256, country: 'US', type: 'space force base', branch: 'Space Force', operator: 'USSF' },
  { name: 'MCB Quantico', latitude: 38.5222, longitude: -77.3186, country: 'US', type: 'marine base', branch: 'Marines', operator: 'USMC' },
  { name: 'MCAS Cherry Point', latitude: 34.9008, longitude: -76.8808, country: 'US', type: 'marine air station', branch: 'Marines', operator: 'USMC' },
  { name: 'Area 51 / Groom Lake', latitude: 37.2431, longitude: -115.8113, country: 'US', type: 'test facility', branch: 'Air Force', operator: 'USAF/CIA' },
  { name: 'Los Alamos National Lab', latitude: 35.8814, longitude: -106.2990, country: 'US', type: 'nuclear lab', branch: 'DOE', operator: 'DOE/NNSA' },
  { name: 'Sandia National Lab', latitude: 35.0584, longitude: -106.5322, country: 'US', type: 'nuclear lab', branch: 'DOE', operator: 'DOE/NNSA' },

  // US - More overseas
  { name: 'Guantanamo Bay', latitude: 19.9023, longitude: -75.0961, country: 'US/CU', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Andersen AFB (Guam)', latitude: 13.5844, longitude: 144.9244, country: 'US', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'MCAS Iwakuni', latitude: 34.1456, longitude: 132.2356, country: 'US/JP', type: 'marine air station', branch: 'Marines', operator: 'USMC' },
  { name: 'Camp Casey (Korea)', latitude: 37.9000, longitude: 127.0500, country: 'US/KR', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Grafenwoehr Training Area', latitude: 49.6817, longitude: 11.8303, country: 'US/DE', type: 'training area', branch: 'Army', operator: 'US Army' },
  { name: 'Spangdahlem Air Base', latitude: 49.9733, longitude: 6.6953, country: 'US/DE', type: 'air force base', branch: 'Air Force', operator: 'USAF' },
  { name: 'Sigonella NAS', latitude: 37.4017, longitude: 14.9222, country: 'US/IT', type: 'naval air station', branch: 'Navy', operator: 'US Navy' },
  { name: 'Souda Bay (Crete)', latitude: 35.5317, longitude: 24.1486, country: 'US/GR', type: 'naval base', branch: 'Navy', operator: 'US Navy' },
  { name: 'Ali Al Salem Air Base', latitude: 29.3467, longitude: 47.5208, country: 'US/KW', type: 'air force base', branch: 'Air Force', operator: 'USAF' },

  // Russia - Additional
  { name: 'Saratov-Engels (TU-160)', latitude: 51.4700, longitude: 46.2100, country: 'RU', type: 'air force base', branch: 'VKS', operator: 'Long Range Aviation' },
  { name: 'Kamchatka Sub Base (Rybachiy)', latitude: 52.9190, longitude: 158.4900, country: 'RU', type: 'submarine base', branch: 'Navy', operator: 'Pacific Fleet' },
  { name: 'Gadzhiyevo Sub Base', latitude: 69.2500, longitude: 33.3300, country: 'RU', type: 'submarine base', branch: 'Navy', operator: 'Northern Fleet' },
  { name: 'Baikonur Cosmodrome', latitude: 45.9650, longitude: 63.3050, country: 'RU/KZ', type: 'space/missile', branch: 'Space Forces', operator: 'Roscosmos' },
  { name: 'Vostochny Cosmodrome', latitude: 51.8844, longitude: 128.3339, country: 'RU', type: 'space/missile', branch: 'Space Forces', operator: 'Roscosmos' },
  { name: 'Sarov (Arzamas-16)', latitude: 54.9333, longitude: 43.3167, country: 'RU', type: 'nuclear', branch: 'Rosatom', operator: 'VNIIEF' },
  { name: 'Novaya Zemlya Test Site', latitude: 73.3800, longitude: 54.9300, country: 'RU', type: 'nuclear test site', branch: 'MoD', operator: 'Russian MoD' },
  { name: 'Crimea (Belbek AB)', latitude: 44.6900, longitude: 33.5700, country: 'RU/UA', type: 'air force base', branch: 'VKS', operator: 'Russian VKS' },
  { name: 'Mozdok Air Base', latitude: 43.7880, longitude: 44.5830, country: 'RU', type: 'air force base', branch: 'VKS', operator: 'Russian VKS' },

  // China - Additional
  { name: 'Xichang Launch Center', latitude: 28.2461, longitude: 102.0264, country: 'CN', type: 'space/missile', branch: 'PLASSF', operator: 'PLA' },
  { name: 'Wenchang Launch Site', latitude: 19.6145, longitude: 110.9510, country: 'CN', type: 'space/missile', branch: 'PLASSF', operator: 'PLA' },
  { name: 'Lop Nur Nuclear Test Site', latitude: 41.5468, longitude: 88.7267, country: 'CN', type: 'nuclear test site', branch: 'PLARF', operator: 'PLA' },
  { name: 'Dalian Naval Base', latitude: 38.9222, longitude: 121.6361, country: 'CN', type: 'naval base', branch: 'PLAN', operator: 'PLA Navy' },
  { name: 'Qingdao Naval Base', latitude: 36.0694, longitude: 120.3444, country: 'CN', type: 'naval base', branch: 'PLAN', operator: 'PLA Navy' },
  { name: 'Subi Reef', latitude: 10.9217, longitude: 114.0833, country: 'CN', type: 'island base', branch: 'Joint', operator: 'PLA' },

  // India - Additional
  { name: 'INS Vikramaditya (Karwar)', latitude: 14.8100, longitude: 74.1200, country: 'IN', type: 'naval base', branch: 'IN', operator: 'Indian Navy' },
  { name: 'Ambala Air Force Station', latitude: 30.3708, longitude: 76.8172, country: 'IN', type: 'air force base', branch: 'IAF', operator: 'Indian Air Force' },
  { name: 'Satish Dhawan Space Centre', latitude: 13.7199, longitude: 80.2304, country: 'IN', type: 'space/missile', branch: 'ISRO', operator: 'ISRO/DRDO' },
  { name: 'Pokhran Test Range', latitude: 26.7317, longitude: 71.7531, country: 'IN', type: 'nuclear test site', branch: 'Army', operator: 'Indian Army' },

  // Japan - Additional
  { name: 'Sasebo Naval Base', latitude: 33.1600, longitude: 129.7200, country: 'JP/US', type: 'naval base', branch: 'JMSDF/USN', operator: 'JMSDF/US Navy' },
  { name: 'Hyakuri Air Base', latitude: 36.1811, longitude: 140.4147, country: 'JP', type: 'air force base', branch: 'JASDF', operator: 'Japan Air Self-Defense Force' },
  { name: 'Camp Fuji', latitude: 35.3000, longitude: 138.9000, country: 'JP/US', type: 'marine base', branch: 'Marines', operator: 'USMC' },

  // South Korea - Additional
  { name: 'Kunsan Air Base', latitude: 35.9036, longitude: 126.6158, country: 'KR/US', type: 'air force base', branch: 'ROKAF/USAF', operator: 'ROKAF/USAF' },
  { name: 'Jinhae Naval Base', latitude: 35.1333, longitude: 128.6667, country: 'KR', type: 'naval base', branch: 'ROKN', operator: 'ROK Navy' },

  // Europe - Additional
  { name: 'Redzikowo (Aegis Ashore)', latitude: 54.4792, longitude: 17.1000, country: 'PL/US', type: 'missile defense', branch: 'Navy', operator: 'US Navy' },
  { name: 'Deveselu (Aegis Ashore)', latitude: 44.0569, longitude: 24.5556, country: 'RO/US', type: 'missile defense', branch: 'Navy', operator: 'US Navy' },
  { name: 'Tapa Military Base', latitude: 59.2597, longitude: 25.9542, country: 'EE/NATO', type: 'army base', branch: 'NATO', operator: 'NATO eFP' },
  { name: 'Adazi Military Base', latitude: 57.0781, longitude: 24.3156, country: 'LV/NATO', type: 'army base', branch: 'NATO', operator: 'NATO eFP' },
  { name: 'Rukla Military Base', latitude: 55.4028, longitude: 23.9583, country: 'LT/NATO', type: 'army base', branch: 'NATO', operator: 'NATO eFP' },
  { name: 'Lask Air Base', latitude: 51.5519, longitude: 19.1792, country: 'PL', type: 'air force base', branch: 'Polish AF', operator: 'Polish Air Force' },
  { name: 'Rygge Air Station', latitude: 59.3783, longitude: 10.7856, country: 'NO', type: 'air force base', branch: 'RNoAF', operator: 'Norwegian Air Force' },
  { name: 'Bodo Air Station', latitude: 67.2689, longitude: 14.3650, country: 'NO', type: 'air force base', branch: 'RNoAF', operator: 'Norwegian Air Force' },
  { name: 'Karlsborg Fortress', latitude: 58.5333, longitude: 14.5167, country: 'SE', type: 'army base', branch: 'Swedish Armed Forces', operator: 'Swedish Army' },
  { name: 'Gotland Garrison', latitude: 57.6342, longitude: 18.2861, country: 'SE', type: 'army base', branch: 'Swedish Armed Forces', operator: 'Swedish Army' },
  { name: 'Rovaniemi Air Base', latitude: 66.5639, longitude: 25.8333, country: 'FI', type: 'air force base', branch: 'Finnish AF', operator: 'Finnish Air Force' },
  { name: 'Mont de Marsan AB', latitude: 43.9117, longitude: -0.5075, country: 'FR', type: 'air force base', branch: "Armee de l'Air", operator: 'French Air Force' },
  { name: 'Ile Longue (SSBN)', latitude: 48.2917, longitude: -4.5083, country: 'FR', type: 'submarine base', branch: 'Marine Nationale', operator: 'French Navy (SSBN)' },
  { name: 'Nörvenich Air Base', latitude: 50.8311, longitude: 6.6581, country: 'DE', type: 'air force base', branch: 'Luftwaffe', operator: 'German Air Force' },
  { name: 'Ghedi Air Base', latitude: 45.4322, longitude: 10.2758, country: 'IT', type: 'air force base', branch: 'AMI', operator: 'Italian Air Force' },
  { name: 'Kleine Brogel Air Base', latitude: 51.1672, longitude: 5.4700, country: 'BE', type: 'air force base', branch: 'BAF', operator: 'Belgian Air Force' },
  { name: 'Volkel Air Base', latitude: 51.6564, longitude: 5.7072, country: 'NL', type: 'air force base', branch: 'RNLAF', operator: 'Dutch Air Force' },
  { name: 'RAF Menwith Hill', latitude: 54.0156, longitude: -1.6886, country: 'UK/US', type: 'signals intelligence', branch: 'NSA/GCHQ', operator: 'NSA/GCHQ' },
  { name: 'RAF Fylingdales', latitude: 54.3614, longitude: -0.6700, country: 'UK', type: 'missile warning', branch: 'RAF', operator: 'RAF/USSF' },

  // Middle East - Additional
  { name: 'Arifjan (Camp)', latitude: 29.0861, longitude: 48.0961, country: 'US/KW', type: 'army base', branch: 'Army', operator: 'US Army' },
  { name: 'Al Dhafra Air Base', latitude: 24.2478, longitude: 54.5475, country: 'US/AE', type: 'air force base', branch: 'Air Force', operator: 'USAF/UAE' },
  { name: 'King Faisal Air Base', latitude: 27.9031, longitude: 45.5281, country: 'SA', type: 'air force base', branch: 'RSAF', operator: 'Royal Saudi Air Force' },
  { name: 'Al Minhad Air Base', latitude: 25.0269, longitude: 55.3658, country: 'AE', type: 'air force base', branch: 'UAE AF', operator: 'UAE Air Force' },
  { name: 'Assab Naval Base', latitude: 13.0717, longitude: 42.6450, country: 'AE/ER', type: 'naval base', branch: 'UAE Navy', operator: 'UAE Armed Forces' },

  // Africa - Additional
  { name: 'Agadez Drone Base (AB 201)', latitude: 16.9678, longitude: 7.9872, country: 'US/NE', type: 'air force base', branch: 'Air Force', operator: 'USAF (Drones)' },
  { name: 'Entebbe (UPDF Air Wing)', latitude: 0.0422, longitude: 32.4433, country: 'UG', type: 'air force base', branch: 'UPDF', operator: 'Uganda Air Force' },

  // South America
  { name: 'Sao Pedro da Aldeia NAB', latitude: -22.8097, longitude: -42.0869, country: 'BR', type: 'naval air base', branch: 'Brazilian Navy', operator: 'Brazilian Navy' },
  { name: 'Alcantara Launch Center', latitude: -2.3733, longitude: -44.3964, country: 'BR', type: 'space/missile', branch: 'Brazilian AF', operator: 'Brazilian Air Force' },

  // ===== RADAR & EARLY WARNING SYSTEMS =====

  // US BMEWS / Space Surveillance
  { name: 'Clear SFS (BMEWS)', latitude: 64.2917, longitude: -149.1903, country: 'US', type: 'radar/early warning', branch: 'Space Force', operator: 'USSF (BMEWS)' },
  { name: 'Cape Cod SFS (PAVE PAWS)', latitude: 41.7542, longitude: -70.5394, country: 'US', type: 'radar/early warning', branch: 'Space Force', operator: 'USSF (PAVE PAWS)' },
  { name: 'Beale AFB (PAVE PAWS)', latitude: 39.1361, longitude: -121.4364, country: 'US', type: 'radar/early warning', branch: 'Space Force', operator: 'USSF (PAVE PAWS)' },
  { name: 'Cavalier SFS (Perimeter Radar)', latitude: 48.7244, longitude: -97.8997, country: 'US', type: 'radar/early warning', branch: 'Space Force', operator: 'USSF (PARCS)' },
  { name: 'Cobra Dane (Eareckson)', latitude: 52.7372, longitude: 174.0928, country: 'US', type: 'radar/early warning', branch: 'Space Force', operator: 'USSF (Cobra Dane)' },
  { name: 'Buckley SFB (SBIRS Ground)', latitude: 39.7086, longitude: -104.7517, country: 'US', type: 'radar/missile warning', branch: 'Space Force', operator: 'USSF (SBIRS)' },
  { name: 'HAARP (Gakona)', latitude: 62.3925, longitude: -145.1528, country: 'US', type: 'research/radar', branch: 'Air Force', operator: 'DARPA/UAF' },

  // NATO Radar
  { name: 'Kurecik Radar Station', latitude: 38.4500, longitude: 38.0333, country: 'TR/US', type: 'radar/early warning', branch: 'NATO', operator: 'US/NATO (AN/TPY-2)' },
  { name: 'Vardo Radar Station (Globus)', latitude: 70.3694, longitude: 31.1097, country: 'NO', type: 'radar/intelligence', branch: 'Norwegian Intel', operator: 'Norwegian Intelligence' },
  { name: 'Flyingdales BMEWS', latitude: 54.3614, longitude: -0.6700, country: 'UK', type: 'radar/early warning', branch: 'RAF', operator: 'RAF/USSF (BMEWS)' },

  // Russian Radar / Early Warning
  { name: 'Voronezh Radar (Lekhtusi)', latitude: 60.2833, longitude: 30.5500, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-M)' },
  { name: 'Voronezh Radar (Armavir)', latitude: 44.9833, longitude: 40.0667, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-DM)' },
  { name: 'Voronezh Radar (Kaliningrad)', latitude: 54.8167, longitude: 20.2667, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-DM)' },
  { name: 'Voronezh Radar (Barnaul)', latitude: 53.3333, longitude: 83.7000, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-DM)' },
  { name: 'Voronezh Radar (Orsk)', latitude: 51.2000, longitude: 58.5667, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-M)' },
  { name: 'Voronezh Radar (Yeniseysk)', latitude: 58.4500, longitude: 92.1500, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-DM)' },
  { name: 'Voronezh Radar (Vorkuta)', latitude: 67.5000, longitude: 64.0000, country: 'RU', type: 'radar/early warning', branch: 'VKS', operator: 'Aerospace Forces (Voronezh-VP)' },
  { name: 'Gabala Radar Station', latitude: 40.8486, longitude: 47.8133, country: 'AZ', type: 'radar/early warning', branch: 'Former Russian', operator: 'Azerbaijan (Former Daryal)' },
  { name: 'Don-2N Radar (Moscow ABM)', latitude: 56.1250, longitude: 37.4500, country: 'RU', type: 'radar/ABM', branch: 'VKS', operator: 'Moscow ABM Defense' },

  // Chinese Radar
  { name: 'Korla OTHR Station', latitude: 41.7500, longitude: 86.1500, country: 'CN', type: 'radar/early warning', branch: 'PLASSF', operator: 'PLA (OTH-B Radar)' },
  { name: 'Xinjiang LPAR', latitude: 42.5000, longitude: 87.0000, country: 'CN', type: 'radar/early warning', branch: 'PLASSF', operator: 'PLA (Large Phased Array)' },

  // ===== NUCLEAR WEAPONS & ENRICHMENT FACILITIES =====

  // US Nuclear Complex
  { name: 'Pantex Plant', latitude: 35.3225, longitude: -101.9572, country: 'US', type: 'nuclear weapons assembly', branch: 'DOE', operator: 'DOE/NNSA' },
  { name: 'Y-12 National Security Complex', latitude: 35.9856, longitude: -84.2539, country: 'US', type: 'nuclear weapons', branch: 'DOE', operator: 'DOE/NNSA (HEU)' },
  { name: 'Savannah River Site', latitude: 33.3472, longitude: -81.7375, country: 'US', type: 'nuclear production', branch: 'DOE', operator: 'DOE/NNSA (Tritium)' },
  { name: 'Lawrence Livermore Nat Lab', latitude: 37.6876, longitude: -121.7078, country: 'US', type: 'nuclear lab', branch: 'DOE', operator: 'DOE/NNSA' },
  { name: 'Idaho National Lab', latitude: 43.5150, longitude: -112.9450, country: 'US', type: 'nuclear research', branch: 'DOE', operator: 'DOE' },
  { name: 'Hanford Site', latitude: 46.5472, longitude: -119.4889, country: 'US', type: 'nuclear production', branch: 'DOE', operator: 'DOE (Plutonium, legacy)' },
  { name: 'Oak Ridge Nat Lab (ORNL)', latitude: 35.9308, longitude: -84.3100, country: 'US', type: 'nuclear research', branch: 'DOE', operator: 'DOE' },
  { name: 'Nevada National Security Site', latitude: 37.0000, longitude: -116.0500, country: 'US', type: 'nuclear test site', branch: 'DOE', operator: 'DOE/NNSA (Test Site)' },
  { name: 'Kansas City Nat Security Campus', latitude: 38.8178, longitude: -94.5467, country: 'US', type: 'nuclear weapons components', branch: 'DOE', operator: 'DOE/NNSA' },

  // Russian Nuclear Complex
  { name: 'Chelyabinsk-70 (Snezhinsk)', latitude: 56.0833, longitude: 60.7333, country: 'RU', type: 'nuclear weapons design', branch: 'Rosatom', operator: 'VNIITF' },
  { name: 'Mayak PA (Ozersk)', latitude: 55.6833, longitude: 60.7000, country: 'RU', type: 'nuclear production', branch: 'Rosatom', operator: 'Rosatom (Plutonium)' },
  { name: 'Seversk (Tomsk-7)', latitude: 56.6000, longitude: 84.8833, country: 'RU', type: 'nuclear enrichment', branch: 'Rosatom', operator: 'Rosatom (HEU)' },
  { name: 'Zheleznogorsk (Krasnoyarsk-26)', latitude: 56.2500, longitude: 93.5333, country: 'RU', type: 'nuclear production', branch: 'Rosatom', operator: 'Rosatom (Plutonium)' },
  { name: 'Semipalatinsk Test Site', latitude: 50.4400, longitude: 77.8100, country: 'KZ', type: 'nuclear test site', branch: 'Legacy', operator: 'Closed (Soviet Tests)' },

  // Other Nuclear
  { name: 'Natanz Enrichment Plant', latitude: 33.7264, longitude: 51.7267, country: 'IR', type: 'nuclear enrichment', branch: 'AEOI', operator: 'Iran (Centrifuges)' },
  { name: 'Fordow Enrichment Plant', latitude: 34.8833, longitude: 51.0500, country: 'IR', type: 'nuclear enrichment', branch: 'AEOI', operator: 'Iran (Underground)' },
  { name: 'Bushehr Nuclear Plant', latitude: 28.8311, longitude: 50.8847, country: 'IR', type: 'nuclear reactor', branch: 'AEOI', operator: 'Iran (Power Reactor)' },
  { name: 'Arak IR-40 Reactor', latitude: 34.0500, longitude: 49.2500, country: 'IR', type: 'nuclear reactor', branch: 'AEOI', operator: 'Iran (Heavy Water)' },
  { name: 'Parchin Military Complex', latitude: 35.5236, longitude: 51.7708, country: 'IR', type: 'weapons research', branch: 'IRGC', operator: 'Iran MoD' },
  { name: 'Dimona Nuclear Facility', latitude: 31.0011, longitude: 35.1444, country: 'IL', type: 'nuclear production', branch: 'IAEC', operator: 'Israel (Plutonium)' },
  { name: 'Kahuta (KRL)', latitude: 33.5886, longitude: 73.3694, country: 'PK', type: 'nuclear enrichment', branch: 'PAEC', operator: 'Pakistan (HEU)' },
  { name: 'Khushab Reactors', latitude: 32.0308, longitude: 72.2172, country: 'PK', type: 'nuclear production', branch: 'PAEC', operator: 'Pakistan (Plutonium)' },
  { name: 'BARC Mumbai', latitude: 19.0119, longitude: 72.9194, country: 'IN', type: 'nuclear research', branch: 'DAE', operator: 'India (Weapons Research)' },
  { name: 'Punggye-ri Test Site', latitude: 41.2808, longitude: 129.0931, country: 'KP', type: 'nuclear test site', branch: 'KPAF', operator: 'DPRK (Underground Tests)' },
  { name: 'Yongbyon Reprocessing', latitude: 39.7983, longitude: 125.7561, country: 'KP', type: 'nuclear reprocessing', branch: 'KPAF', operator: 'DPRK (Plutonium)' },
  { name: 'Sellafield', latitude: 54.4200, longitude: -3.5003, country: 'UK', type: 'nuclear reprocessing', branch: 'MOD/NDA', operator: 'UK (Reprocessing)' },
  { name: 'AWE Aldermaston', latitude: 51.3564, longitude: -1.1489, country: 'UK', type: 'nuclear weapons design', branch: 'MOD', operator: 'UK (Warhead Design)' },
  { name: 'AWE Burghfield', latitude: 51.4067, longitude: -1.0269, country: 'UK', type: 'nuclear weapons assembly', branch: 'MOD', operator: 'UK (Warhead Assembly)' },
  { name: 'CEA-DAM (Valduc)', latitude: 47.4833, longitude: 4.7333, country: 'FR', type: 'nuclear weapons', branch: 'CEA', operator: 'France (Warheads)' },
  { name: 'Moruroa Atoll', latitude: -21.8333, longitude: -138.9000, country: 'FR', type: 'nuclear test site', branch: 'CEA', operator: 'France (Closed Test Site)' },

  // ===== INTELLIGENCE FACILITIES =====
  { name: 'NSA Headquarters (Fort Meade)', latitude: 39.1086, longitude: -76.7714, country: 'US', type: 'signals intelligence', branch: 'NSA', operator: 'NSA' },
  { name: 'CIA Headquarters (Langley)', latitude: 38.9517, longitude: -77.1467, country: 'US', type: 'intelligence HQ', branch: 'CIA', operator: 'CIA' },
  { name: 'NRO Headquarters', latitude: 38.9536, longitude: -77.4439, country: 'US', type: 'intelligence HQ', branch: 'NRO', operator: 'NRO (Spy Satellites)' },
  { name: 'NSA Utah Data Center', latitude: 40.4283, longitude: -111.9333, country: 'US', type: 'signals intelligence', branch: 'NSA', operator: 'NSA (Data Center)' },
  { name: 'NSA Georgia (Fort Eisenhower)', latitude: 33.4147, longitude: -82.1342, country: 'US', type: 'signals intelligence', branch: 'NSA', operator: 'NSA' },
  { name: 'GCHQ Cheltenham', latitude: 51.8986, longitude: -2.1244, country: 'UK', type: 'signals intelligence', branch: 'GCHQ', operator: 'UK SIGINT' },
  { name: 'GCHQ Bude', latitude: 50.8283, longitude: -4.5472, country: 'UK', type: 'signals intelligence', branch: 'GCHQ', operator: 'UK (Cable Taps)' },
  { name: 'ASD Canberra', latitude: -35.3194, longitude: 149.0903, country: 'AU', type: 'signals intelligence', branch: 'ASD', operator: 'Australia SIGINT' },
  { name: 'CSE Ottawa', latitude: 45.3847, longitude: -75.6914, country: 'CA', type: 'signals intelligence', branch: 'CSE', operator: 'Canada SIGINT' },
  { name: 'GCSB Waihopai', latitude: -41.5833, longitude: 173.7667, country: 'NZ', type: 'signals intelligence', branch: 'GCSB', operator: 'New Zealand SIGINT' },
  { name: 'Bad Aibling Station', latitude: 47.8717, longitude: 12.0167, country: 'DE/US', type: 'signals intelligence', branch: 'BND/NSA', operator: 'BND/NSA' },
  { name: 'Mossad HQ (Tel Aviv)', latitude: 32.1003, longitude: 34.8361, country: 'IL', type: 'intelligence HQ', branch: 'Mossad', operator: 'Mossad' },
  { name: 'Unit 8200 (Urim)', latitude: 31.3333, longitude: 34.4667, country: 'IL', type: 'signals intelligence', branch: 'IDF', operator: 'Unit 8200 (SIGINT)' },
  { name: 'GRU HQ (Khodinka)', latitude: 55.7831, longitude: 37.5275, country: 'RU', type: 'intelligence HQ', branch: 'GRU', operator: 'Russian Military Intel' },
  { name: 'SVR HQ (Yasenevo)', latitude: 55.5833, longitude: 37.4833, country: 'RU', type: 'intelligence HQ', branch: 'SVR', operator: 'Russian Foreign Intel' },
  { name: 'MSS Beijing', latitude: 39.9097, longitude: 116.3975, country: 'CN', type: 'intelligence HQ', branch: 'MSS', operator: 'China State Security' },
  { name: 'ISI HQ Islamabad', latitude: 33.7197, longitude: 73.0458, country: 'PK', type: 'intelligence HQ', branch: 'ISI', operator: 'Pakistan ISI' },
  { name: 'RAW HQ New Delhi', latitude: 28.5900, longitude: 77.1992, country: 'IN', type: 'intelligence HQ', branch: 'RAW', operator: 'India RAW' },
  { name: 'DGSE Paris', latitude: 48.8333, longitude: 2.4000, country: 'FR', type: 'intelligence HQ', branch: 'DGSE', operator: 'French Foreign Intel' },
  { name: 'BND Berlin', latitude: 52.5167, longitude: 13.3667, country: 'DE', type: 'intelligence HQ', branch: 'BND', operator: 'German Foreign Intel' },

  // ===== SPECIAL OPERATIONS / UNCONVENTIONAL =====
  { name: 'Dam Neck (DEVGRU/SEAL Team 6)', latitude: 36.8108, longitude: -75.9675, country: 'US', type: 'special operations', branch: 'Navy', operator: 'DEVGRU (SEAL Team 6)' },
  { name: 'Fort Liberty (Delta Force)', latitude: 35.1500, longitude: -79.0000, country: 'US', type: 'special operations', branch: 'Army', operator: '1st SFOD-D (Delta Force)' },
  { name: 'Hurlburt Field (AFSOC)', latitude: 30.4278, longitude: -86.6894, country: 'US', type: 'special operations', branch: 'Air Force', operator: 'AFSOC' },
  { name: 'Fort Moore (Ranger School)', latitude: 32.3622, longitude: -84.9561, country: 'US', type: 'special operations', branch: 'Army', operator: '75th Ranger Regiment' },
  { name: 'RAF Hereford (SAS)', latitude: 52.0564, longitude: -2.7158, country: 'UK', type: 'special operations', branch: 'Army', operator: '22 SAS Regiment' },
  { name: 'Poole (SBS)', latitude: 50.7106, longitude: -1.9872, country: 'UK', type: 'special operations', branch: 'Royal Navy', operator: 'Special Boat Service' },
  { name: 'Cercottes (1er RPIMa/COS)', latitude: 47.9833, longitude: 1.7833, country: 'FR', type: 'special operations', branch: 'Army', operator: 'French Special Forces' },
  { name: 'Calw (KSK)', latitude: 48.7167, longitude: 8.7333, country: 'DE', type: 'special operations', branch: 'Army', operator: 'German KSK' },
  { name: 'Sde Dov (Sayeret Matkal)', latitude: 32.1003, longitude: 34.7819, country: 'IL', type: 'special operations', branch: 'IDF', operator: 'Sayeret Matkal' },
  { name: 'Sennybridge (UKSF Training)', latitude: 51.9667, longitude: -3.5833, country: 'UK', type: 'special operations training', branch: 'UKSF', operator: 'UK Special Forces' },

  // ===== WEAPONS TESTING & RESEARCH =====
  { name: 'White Sands Missile Range', latitude: 32.3900, longitude: -106.4775, country: 'US', type: 'weapons testing', branch: 'Army', operator: 'US Army (Missile Testing)' },
  { name: 'Dugway Proving Ground', latitude: 40.1861, longitude: -112.9372, country: 'US', type: 'weapons testing', branch: 'Army', operator: 'US Army (CBW Defense)' },
  { name: 'Aberdeen Proving Ground', latitude: 39.4667, longitude: -76.1306, country: 'US', type: 'weapons testing', branch: 'Army', operator: 'US Army (Ordnance)' },
  { name: 'China Lake NAWC', latitude: 35.6847, longitude: -117.6861, country: 'US', type: 'weapons testing', branch: 'Navy', operator: 'US Navy (Weapons Dev)' },
  { name: 'Tonopah Test Range', latitude: 37.7986, longitude: -116.7806, country: 'US', type: 'weapons testing', branch: 'Air Force', operator: 'USAF (Stealth Testing)' },
  { name: 'Kapustin Yar', latitude: 48.5717, longitude: 46.2944, country: 'RU', type: 'weapons testing', branch: 'MoD', operator: 'Russian MoD (Missile Tests)' },
  { name: 'Sary-Shagan', latitude: 46.3917, longitude: 73.5833, country: 'RU/KZ', type: 'weapons testing', branch: 'VKS', operator: 'Russian ABM Testing' },
  { name: 'Woomera Test Range', latitude: -31.1994, longitude: 136.8344, country: 'AU', type: 'weapons testing', branch: 'ADF', operator: 'Australian Defence' },
  { name: 'Hebrides Range (Benbecula)', latitude: 57.4667, longitude: -7.4000, country: 'UK', type: 'weapons testing', branch: 'MOD', operator: 'UK MOD (Missile Testing)' },
  { name: 'Biscarrosse CEL', latitude: 44.3667, longitude: -1.2333, country: 'FR', type: 'weapons testing', branch: 'DGA', operator: 'France (Missile Testing)' },
  { name: 'Chandipur ITR', latitude: 21.4525, longitude: 86.7392, country: 'IN', type: 'weapons testing', branch: 'DRDO', operator: 'India (Missile Testing)' },
  { name: 'Wheeler Island (Abdul Kalam)', latitude: 20.7475, longitude: 87.0833, country: 'IN', type: 'weapons testing', branch: 'DRDO', operator: 'India (Missile Tests)' },

  // ===== CYBER WARFARE / ELECTRONIC WARFARE =====
  { name: 'US Cyber Command (Fort Meade)', latitude: 39.1083, longitude: -76.7711, country: 'US', type: 'cyber warfare', branch: 'USCYBERCOM', operator: 'US Cyber Command' },
  { name: 'NCSC (UK Cyber)', latitude: 51.4850, longitude: -0.1553, country: 'UK', type: 'cyber warfare', branch: 'NCSC', operator: 'UK Cyber Security' },
  { name: 'PLA SSF HQ (Beijing)', latitude: 39.9400, longitude: 116.4200, country: 'CN', type: 'cyber warfare', branch: 'PLA SSF', operator: 'PLA (Cyber/EW/Space)' },

  // ===== MARITIME CHOKEPOINTS & STRATEGIC =====
  { name: 'Changi Naval Base', latitude: 1.3203, longitude: 103.9769, country: 'SG', type: 'naval base', branch: 'RSN', operator: 'Singapore Navy' },
  { name: 'Cam Ranh Bay', latitude: 11.9236, longitude: 109.1911, country: 'VN', type: 'naval base', branch: 'VPN', operator: 'Vietnam Navy' },
  { name: 'Karachi Naval Dockyard', latitude: 24.8422, longitude: 66.9819, country: 'PK', type: 'naval base', branch: 'PN', operator: 'Pakistan Navy' },
  { name: 'Ream Naval Base', latitude: 10.5000, longitude: 103.6333, country: 'KH/CN', type: 'naval base', branch: 'RCAF', operator: 'Cambodia/PLA Navy' },
  { name: 'Hambantota Port', latitude: 6.1186, longitude: 81.1106, country: 'LK/CN', type: 'dual-use port', branch: 'Civilian/Military', operator: 'China Merchants Port' },
  { name: 'Gwadar Port', latitude: 25.1264, longitude: 62.3225, country: 'PK/CN', type: 'dual-use port', branch: 'Civilian/Military', operator: 'China/Pakistan' },
  { name: 'Berbera Base', latitude: 10.4389, longitude: 45.0319, country: 'SO/AE', type: 'naval/air base', branch: 'UAE', operator: 'UAE Armed Forces' },

  // ===== STRATEGIC BOMBER BASES =====
  { name: 'Dyess AFB (B-1B)', latitude: 32.4208, longitude: -99.8546, country: 'US', type: 'bomber base', branch: 'Air Force', operator: 'USAF (B-1B Lancer)' },
  { name: 'Ellsworth AFB (B-1B)', latitude: 44.1453, longitude: -103.1057, country: 'US', type: 'bomber base', branch: 'Air Force', operator: 'USAF (B-1B Lancer)' },
  { name: 'Tinker AFB (E-6B)', latitude: 35.4147, longitude: -97.3864, country: 'US', type: 'command & control', branch: 'Air Force', operator: 'USAF (TACAMO/E-6B)' },
  { name: 'Ukrainka Air Base (TU-95)', latitude: 51.1700, longitude: 128.4000, country: 'RU', type: 'bomber base', branch: 'VKS', operator: 'Russian Long Range Aviation' },
  { name: 'Shaykovka Air Base (TU-22M3)', latitude: 54.0167, longitude: 34.1500, country: 'RU', type: 'bomber base', branch: 'VKS', operator: 'Russian Long Range Aviation' },
  { name: 'Nanchang AB (H-6)', latitude: 28.6000, longitude: 115.9000, country: 'CN', type: 'bomber base', branch: 'PLAAF', operator: 'PLA Air Force (H-6K/N)' },

  // ===== BALLISTIC MISSILE SUBMARINE (SSBN) BASES =====
  { name: 'Naval Submarine Base New London', latitude: 41.3875, longitude: -72.0897, country: 'US', type: 'submarine base', branch: 'Navy', operator: 'US Navy (SSN/SSBN)' },
  { name: 'Bangor (Trident SSBN)', latitude: 47.7219, longitude: -122.7264, country: 'US', type: 'submarine base', branch: 'Navy', operator: 'US Navy (Ohio SSBN)' },
  { name: 'Ile Longue (SSBN Pens)', latitude: 48.2917, longitude: -4.5083, country: 'FR', type: 'submarine base', branch: 'Marine Nationale', operator: 'France (Triomphant SSBN)' },
  { name: 'Visakhapatnam (INS Varsha)', latitude: 17.7833, longitude: 83.3667, country: 'IN', type: 'submarine base', branch: 'IN', operator: 'India Navy (Arihant SSBN)' },
  { name: 'Hainan SSBN Base (Longpo)', latitude: 18.2000, longitude: 109.5500, country: 'CN', type: 'submarine base', branch: 'PLAN', operator: 'PLA Navy (Jin SSBN)' },

  // ===== EGYPT =====
  { name: 'Cairo West Air Base', latitude: 30.1164, longitude: 30.9153, country: 'EG', type: 'air force base', branch: 'EAF', operator: 'Egyptian Air Force' },
  { name: 'Mersa Matruh Military Base', latitude: 31.3253, longitude: 27.2217, country: 'EG', type: 'air force base', branch: 'EAF', operator: 'Egyptian Air Force' },
  { name: 'Hurghada Naval Base', latitude: 27.1783, longitude: 33.7994, country: 'EG', type: 'naval base', branch: 'EN', operator: 'Egyptian Navy' },
  { name: 'Berenice Military Base', latitude: 23.9461, longitude: 35.4689, country: 'EG', type: 'naval/air base', branch: 'Joint', operator: 'Egyptian Armed Forces' },
  { name: 'Mohamed Naguib Military Base', latitude: 31.0000, longitude: 27.8333, country: 'EG', type: 'army base', branch: 'Army', operator: 'Egyptian Army (Largest in ME)' },
  { name: 'Inshas Nuclear Research Center', latitude: 30.2956, longitude: 31.4108, country: 'EG', type: 'nuclear research', branch: 'EAEA', operator: 'Egypt Atomic Energy' },

  // ===== SOUTH AFRICA =====
  { name: 'AFB Waterkloof', latitude: -25.8097, longitude: 28.2225, country: 'ZA', type: 'air force base', branch: 'SAAF', operator: 'South African Air Force' },
  { name: 'Simon\'s Town Naval Base', latitude: -34.1936, longitude: 18.4294, country: 'ZA', type: 'naval base', branch: 'SAN', operator: 'South African Navy' },
  { name: 'AFB Langebaanweg', latitude: -33.0647, longitude: 18.1600, country: 'ZA', type: 'air force base', branch: 'SAAF', operator: 'South African Air Force' },
  { name: 'Overberg Test Range', latitude: -34.6167, longitude: 20.2500, country: 'ZA', type: 'weapons testing', branch: 'ARMSCOR', operator: 'Denel/ARMSCOR' },
  { name: 'Pelindaba Nuclear Complex', latitude: -25.7833, longitude: 27.9333, country: 'ZA', type: 'nuclear research', branch: 'NECSA', operator: 'South Africa (Former weapons)' },

  // ===== TURKEY (domestic) =====
  { name: 'Konya Air Base', latitude: 37.9800, longitude: 32.5617, country: 'TR', type: 'air force base', branch: 'TurAF', operator: 'Turkish Air Force (AWACS)' },
  { name: 'Aksaz Naval Base', latitude: 36.9497, longitude: 28.3875, country: 'TR', type: 'naval base', branch: 'TN', operator: 'Turkish Navy' },
  { name: 'Golcuk Naval Base', latitude: 40.7167, longitude: 29.8333, country: 'TR', type: 'naval base', branch: 'TN', operator: 'Turkish Navy (HQ)' },
  { name: 'Diyarbakir Air Base', latitude: 37.8939, longitude: 40.2011, country: 'TR', type: 'air force base', branch: 'TurAF', operator: 'Turkish Air Force' },
  { name: 'Batman Air Base', latitude: 37.9333, longitude: 41.1167, country: 'TR', type: 'air force base', branch: 'TurAF', operator: 'Turkish Air Force (Drones)' },

  // ===== AUSTRALIA (additional) =====
  { name: 'RAAF Base Darwin', latitude: -12.4147, longitude: 130.8756, country: 'AU', type: 'air force base', branch: 'RAAF', operator: 'Royal Australian Air Force' },
  { name: 'RAAF Base Tindal', latitude: -14.5211, longitude: 132.3781, country: 'AU', type: 'air force base', branch: 'RAAF', operator: 'RAAF (B-52 rotations)' },
  { name: 'RAAF Base Amberley', latitude: -27.6406, longitude: 152.7111, country: 'AU', type: 'air force base', branch: 'RAAF', operator: 'Royal Australian Air Force' },
  { name: 'Harold E. Holt NCS (Exmouth)', latitude: -21.8156, longitude: 114.1656, country: 'AU/US', type: 'signals intelligence', branch: 'Joint', operator: 'AUS/US (VLF Comms)' },
  { name: 'Shoalwater Bay Training Area', latitude: -22.3333, longitude: 150.2500, country: 'AU', type: 'training area', branch: 'ADF', operator: 'Australian Defence' },

  // ===== SPAIN =====
  { name: 'Moron Air Base', latitude: 37.1742, longitude: -5.6153, country: 'US/ES', type: 'air force base', branch: 'Air Force', operator: 'USAF/Spanish Air Force' },
  { name: 'Zaragoza Air Base', latitude: 41.6622, longitude: -1.0156, country: 'ES', type: 'air force base', branch: 'EdA', operator: 'Spanish Air Force' },
  { name: 'Ferrol Naval Base', latitude: 43.4667, longitude: -8.2333, country: 'ES', type: 'naval base', branch: 'Armada', operator: 'Spanish Navy' },

  // ===== PORTUGAL =====
  { name: 'Lajes Field (Azores)', latitude: 38.7617, longitude: -27.0908, country: 'PT/US', type: 'air force base', branch: 'FAP/USAF', operator: 'Portuguese/US Air Force' },

  // ===== SOUTH KOREA (domestic) =====
  { name: 'Gyeryongdae (ROK HQ)', latitude: 36.3603, longitude: 127.0019, country: 'KR', type: 'headquarters', branch: 'ROK JCS', operator: 'ROK Joint Chiefs' },
  { name: 'Seongnam Air Base (ROKAF HQ)', latitude: 37.4442, longitude: 127.1131, country: 'KR', type: 'air force base', branch: 'ROKAF', operator: 'ROK Air Force HQ' },
  { name: 'Daegu Air Base', latitude: 35.8964, longitude: 128.6553, country: 'KR', type: 'air force base', branch: 'ROKAF', operator: 'ROK Air Force' },
  { name: 'Jinhae-Changwon Naval HQ', latitude: 35.1500, longitude: 128.6800, country: 'KR', type: 'naval base', branch: 'ROKN', operator: 'ROK Navy HQ' },

  // ===== JAPAN (domestic) =====
  { name: 'Yokota Air Base', latitude: 35.7485, longitude: 139.3485, country: 'US/JP', type: 'air force base', branch: 'USAF/JASDF', operator: 'USAF (PACAF HQ Japan)' },
  { name: 'Camp Asaka (JGSDF HQ)', latitude: 35.7894, longitude: 139.5486, country: 'JP', type: 'headquarters', branch: 'JGSDF', operator: 'Japan Ground Self-Defense Force' },
  { name: 'Kure Naval Base', latitude: 34.2333, longitude: 132.5500, country: 'JP', type: 'naval base', branch: 'JMSDF', operator: 'Japan Maritime Self-Defense Force' },
  { name: 'Chitose Air Base', latitude: 42.7944, longitude: 141.6664, country: 'JP', type: 'air force base', branch: 'JASDF', operator: 'Japan Air Self-Defense Force' },
  { name: 'Naha Air Base', latitude: 26.1958, longitude: 127.6458, country: 'JP', type: 'air force base', branch: 'JASDF', operator: 'JASDF (Okinawa)' },

  // ===== GREECE =====
  { name: 'Larissa Air Base', latitude: 39.6500, longitude: 22.4172, country: 'GR', type: 'air force base', branch: 'HAF', operator: 'Hellenic Air Force' },
  { name: 'Salamis Naval Base', latitude: 37.9500, longitude: 23.5000, country: 'GR', type: 'naval base', branch: 'HN', operator: 'Hellenic Navy' },

  // ===== ITALY (additional) =====
  { name: 'Taranto Naval Base', latitude: 40.4667, longitude: 17.2000, country: 'IT', type: 'naval base', branch: 'MM', operator: 'Italian Navy' },
  { name: 'Amendola Air Base (F-35)', latitude: 41.5361, longitude: 15.7181, country: 'IT', type: 'air force base', branch: 'AMI', operator: 'Italian Air Force (F-35)' },

  // ===== POLAND (additional) =====
  { name: 'Powidz Air Base', latitude: 52.3794, longitude: 17.8539, country: 'PL', type: 'air force base', branch: 'Polish AF', operator: 'Polish Air Force' },
  { name: 'Camp Kosciuszko (Poznan)', latitude: 52.4064, longitude: 16.9253, country: 'PL/US', type: 'army base', branch: 'US Army', operator: 'US Army V Corps FWD' },

  // ===== UAE (additional) =====
  { name: 'Jebel Ali Naval Facility', latitude: 25.0167, longitude: 55.0833, country: 'AE', type: 'naval base', branch: 'UAE Navy', operator: 'UAE Navy' },

  // ===== TAIWAN (additional) =====
  { name: 'Chiashan Air Base (Mountain)', latitude: 22.7833, longitude: 121.1833, country: 'TW', type: 'air force base', branch: 'ROCAF', operator: 'ROC Air Force (Underground)' },
  { name: 'Pingtung Air Base', latitude: 22.6961, longitude: 120.4822, country: 'TW', type: 'air force base', branch: 'ROCAF', operator: 'ROC Air Force' },

  // ===== BRAZIL (additional) =====
  { name: 'Brasilia AB (COMGAR)', latitude: -15.8656, longitude: -47.9206, country: 'BR', type: 'air force base', branch: 'FAB', operator: 'Brazilian Air Force HQ' },
  { name: 'Base Naval de Val-de-Caes', latitude: -1.4383, longitude: -48.4833, country: 'BR', type: 'naval base', branch: 'MB', operator: 'Brazilian Navy (Amazon)' },

  // ===== CANADA =====
  { name: 'CFB Esquimalt', latitude: 48.4322, longitude: -123.4139, country: 'CA', type: 'naval base', branch: 'RCN', operator: 'Royal Canadian Navy (Pacific)' },
  { name: 'CFB Halifax', latitude: 44.6656, longitude: -63.5900, country: 'CA', type: 'naval base', branch: 'RCN', operator: 'Royal Canadian Navy (Atlantic)' },
  { name: 'CFB Cold Lake', latitude: 54.4050, longitude: -110.2789, country: 'CA', type: 'air force base', branch: 'RCAF', operator: 'Royal Canadian Air Force' },
  { name: 'CFS Alert', latitude: 82.5018, longitude: -62.3481, country: 'CA', type: 'signals intelligence', branch: 'CAF', operator: 'Canadian Armed Forces (Northernmost)' },
  { name: 'CFB Trenton', latitude: 44.1189, longitude: -77.5281, country: 'CA', type: 'air force base', branch: 'RCAF', operator: 'RCAF (Airlift HQ)' },
  { name: 'NORAD (Cheyenne Mountain)', latitude: 38.7446, longitude: -104.8464, country: 'US/CA', type: 'command & control', branch: 'NORAD', operator: 'NORAD/USNORTHCOM' },
];


export function loadMilitaryBases(): void {
  const result = queryOne('SELECT COUNT(*) as count FROM military_bases');
  const existingCount = (result?.count as number) || 0;

  const paramSets = KNOWN_BASES.map(base => [
    base.name, base.latitude, base.longitude, base.country, base.type, base.branch, base.operator, 'curated',
  ]);

  runMany(
    `INSERT OR IGNORE INTO military_bases (name, latitude, longitude, country, type, branch, operator, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    paramSets,
  );

  const afterResult = queryOne('SELECT COUNT(*) as count FROM military_bases');
  const newCount = (afterResult?.count as number) || 0;
  const added = newCount - existingCount;

  if (added > 0) {
    console.log(`[Bases] Added ${added} new entries (total: ${newCount})`);
  } else {
    console.log(`[Bases] ${newCount} military installations loaded`);
  }
}

export function getMilitaryBases(): MilitaryBase[] {
  const cacheKey = 'military_bases';
  const cached = cache.get<MilitaryBase[]>(cacheKey);
  if (cached) return cached;

  const rows = queryAll('SELECT * FROM military_bases') as unknown as MilitaryBase[];
  cache.set(cacheKey, rows, 60 * 60 * 1000);
  return rows;
}
