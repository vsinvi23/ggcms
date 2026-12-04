import type { Condition } from "@/types";

export const conditions: Condition[] = [
  {
    slug: "joint-and-muscle-pain",
    name: "Joint and muscle pain",
    summary: "Stiffness, aching joints and muscle soreness that affect daily movement.",
    symptoms: ["Morning stiffness", "Pain on movement", "Swelling or heaviness in joints", "Muscle tightness after activity"],
    approach:
      "Your doctor reviews history, activity, diet and digestion, then may combine external therapies, internal medicines and movement advice. Plans are reviewed regularly and work alongside any conventional care you are receiving.",
    treatmentSlugs: ["kizhi", "abhyanga", "basti", "ayurvedic-consultation"],
    doctorSlugs: ["dr-arjun-mishra", "dr-meera-tripathi"],
    articleSlugs: ["joint-care-in-everyday-life"],
    icon: "bone",
  },
  {
    slug: "digestive-health",
    name: "Digestive health",
    summary: "Bloating, acidity, irregular appetite and bowel concerns.",
    symptoms: ["Bloating or gas", "Acidity or heartburn", "Irregular appetite", "Constipation or loose stools"],
    approach:
      "Ayurveda places digestion (agni) at the centre of health. Consultation looks at meal timing, food choices, stress and sleep before suggesting diet, herbs or therapies.",
    treatmentSlugs: ["ayurvedic-consultation", "panchakarma", "basti"],
    doctorSlugs: ["dr-meera-tripathi"],
    articleSlugs: ["ayurvedic-tips-for-better-digestion", "understanding-panchakarma"],
    icon: "leaf",
  },
  {
    slug: "skin-and-hair",
    name: "Skin and hair",
    summary: "Dryness, recurring skin concerns, hair fall and scalp issues.",
    symptoms: ["Dry or itchy skin", "Recurring breakouts", "Hair thinning", "Dandruff or scalp irritation"],
    approach:
      "Skin and hair are viewed in relation to digestion, stress and routine. Your doctor may advise diet changes, topical care and selected therapies.",
    treatmentSlugs: ["udwartana", "abhyanga", "nasya", "ayurvedic-consultation"],
    doctorSlugs: ["dr-lakshmi-pandey"],
    articleSlugs: ["skin-and-hair-care-the-ayurvedic-way"],
    icon: "sparkles",
  },
  {
    slug: "stress-and-sleep",
    name: "Stress and sleep",
    summary: "Restlessness, difficulty sleeping and mental fatigue.",
    symptoms: ["Trouble falling asleep", "Waking unrefreshed", "Irritability or anxiety", "Mental tiredness"],
    approach:
      "Consultation explores daily routine, work patterns and diet. Calming therapies, evening routines and herbs may be suggested. Seek urgent care if you experience severe distress.",
    treatmentSlugs: ["shirodhara", "abhyanga", "nasya", "ayurvedic-consultation"],
    doctorSlugs: ["dr-lakshmi-pandey", "dr-rohan-srivastava"],
    articleSlugs: ["ayurvedic-routine-for-better-sleep"],
    icon: "moon",
  },
  {
    slug: "diabetes-thyroid-blood-pressure",
    name: "Diabetes, thyroid and blood pressure support",
    summary: "Supportive lifestyle and dietary care alongside your regular medical treatment.",
    symptoms: ["Fatigue", "Weight changes", "Difficulty managing diet", "Need for lifestyle guidance"],
    approach:
      "Ayurvedic care here is supportive only. Do not stop or change prescribed medicines without your physician. Your doctor focuses on diet, routine and monitoring, coordinated with your regular care.",
    treatmentSlugs: ["ayurvedic-consultation", "panchakarma"],
    doctorSlugs: ["dr-meera-tripathi", "dr-rohan-srivastava"],
    articleSlugs: ["ayurvedic-tips-for-better-digestion"],
    icon: "activity",
  },
  {
    slug: "womens-health",
    name: "Women's health",
    summary: "Menstrual wellbeing, hormonal balance and life-stage support.",
    symptoms: ["Irregular cycles", "Period discomfort", "Fatigue", "Perimenopausal symptoms"],
    approach:
      "Consultation is private and unhurried, covering cycle history, diet, stress and sleep. Plans are individualised and coordinated with your gynaecologist where needed.",
    treatmentSlugs: ["ayurvedic-consultation", "abhyanga", "shirodhara"],
    doctorSlugs: ["dr-lakshmi-pandey"],
    articleSlugs: ["ayurvedic-routine-for-better-sleep"],
    icon: "flower",
  },
  {
    slug: "respiratory-health",
    name: "Respiratory health",
    summary: "Recurrent cold, congestion and seasonal sensitivities.",
    symptoms: ["Blocked nose", "Seasonal allergies", "Recurrent cough", "Heaviness in the chest or head"],
    approach:
      "Your doctor assesses triggers, seasonal patterns and diet, and may suggest nasya, steam and herbal support. Breathlessness or chest pain needs urgent medical attention.",
    treatmentSlugs: ["nasya", "ayurvedic-consultation"],
    doctorSlugs: ["dr-arjun-mishra", "dr-rohan-srivastava"],
    articleSlugs: ["understanding-panchakarma"],
    icon: "wind",
  },
  {
    slug: "lifestyle-disorders",
    name: "Lifestyle disorders",
    summary: "Weight, low energy and routine-related imbalances in busy lives.",
    symptoms: ["Weight gain", "Low energy", "Irregular sleep and meals", "Sedentary habits"],
    approach:
      "The focus is on sustainable changes: meal timing, movement, sleep and, where suitable, supervised therapies such as udwartana or panchakarma.",
    treatmentSlugs: ["udwartana", "panchakarma", "ayurvedic-consultation"],
    doctorSlugs: ["dr-meera-tripathi", "dr-rohan-srivastava"],
    articleSlugs: ["ayurvedic-tips-for-better-digestion", "ayurvedic-routine-for-better-sleep"],
    icon: "heart",
  },
];
