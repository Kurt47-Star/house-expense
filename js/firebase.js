// js/firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 1. ใส่ค่า Firebase Config ของโปรเจกต์หมอตรงนี้
// (คัดลอกจาก Firebase Console -> Project Settings)
// ==========================================
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDlnYdFNfQGkKZ71EaQn2RDI_SRqEHsxpg",
  authDomain: "house-trak-su.firebaseapp.com",
  databaseURL: "https://house-trak-su-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "house-trak-su",
  storageBucket: "house-trak-su.firebasestorage.app",
  messagingSenderId: "88981883976",
  appId: "1:88981883976:web:8a0d34417768fcc014dc7d",
  measurementId: "G-Q4ERD2YLNG"
};

// ใส่ ImgBB API Key สำหรับอัปโหลดสลิป (สมัครฟรีที่ api.imgbb.com)
export const IMGBB_API_KEY = "bd7dc05ae26eb1197566f5afe786bff8";

// ใส่เบอร์พร้อมเพย์ของคนรับเงินกองกลาง/ค่าบ้าน (สำหรับสร้าง QR ฝังยอดเงิน)
export const HOUSE_PROMPTPAY_ID = "0927472328";

// ==========================================
// 2. รายชื่อสมาชิกในบ้าน (แก้ไขชื่อ/อิโมจิได้)
// ==========================================
export const MEMBERS = [
  { id: "m1", name: "ช็อกเกอร์", emoji: "⚡", role: "admin" },
  { id: "m2", name: "น้องฟ้าคนงาม", emoji: "✨", role: "member" },
  { id: "m3", name: "แพรวา", emoji: "🐨", role: "member" },
  { id: "m4", name: "เกอร์", emoji: "🔋", role: "member" }
];

// ==========================================
// 3. เริ่มต้นการเชื่อมต่อ Firestore
// ==========================================
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// สร้างโครงสร้างข้อมูลเริ่มต้นสำหรับแต่ละเดือน (เช่น "2026-12")
export function createDefaultMonthData(monthKey) {
  const memberBills = {};
  const weeklyFund = { w1: {}, w2: {}, w3: {}, w4: {} };
  const fuelParticipants = {};

  MEMBERS.forEach(m => {
    memberBills[m.id] = { rent: false, water: false, electric: false, internet: false };
    weeklyFund.w1[m.id] = false;
    weeklyFund.w2[m.id] = false;
    weeklyFund.w3[m.id] = false;
    weeklyFund.w4[m.id] = false;
    fuelParticipants[m.id] = true;
  });

  return {
    monthKey,
    bills: {
      rent: 0,       // ค่าเช่าบ้านรวม
      water: 0,      // ค่าน้ำรวม
      electric: 0,   // ค่าไฟรวม
      internet: 0,   // ค่าเน็ตรวม
      carryOverNet: 0 // ค่าเน็ตทบยอด (ถ้ามี)
    },
    memberBills,     // สถานะจ่ายบิลรายหมวดของแต่ละคน
    weeklyTargetPerPerson: 150, // เป้าโอนกองกลางต่อสัปดาห์/คน
    weeklyFund,      // สถานะโอนกองกลาง 4 สัปดาห์
    advances: [],    // รายการสำรองจ่ายส่วนตัว { id, memberId, title, amount, date, slipUrl }
    settlements: [], // รายการโอนคืน/เคลียร์ยอด { id, fromId, toId, amount, method, date }
    fuel: {
      totalCost: 0,
      participants: fuelParticipants,
      isFilled: false
    },
    slipHashes: []   // เก็บลายนิ้วมือสลิป (ยอด+วันเวลา) กันอัปสลิปซ้ำ
  };
}

// ข้อมูลส่วนกลางของบ้าน (เวรประจำบ้าน & สถิติปลดล็อก Achievement)
export function createDefaultHouseGlobal() {
  return {
    routines: [
      {
        id: "r_water",
        title: "เอาถังน้ำมาเปลี่ยน / ตั้งขวดน้ำ",
        icon: "💧",
        dayOfWeek: 3, // 0=อา, 1=จ, 2=อ, 3=พ, 4=พฤ, 5=ศ, 6=ส
        queue: ["m1", "m2", "m3", "m4"],
        currentIndex: 0,
        doneThisWeek: false
      },
      {
        id: "r_trash",
        title: "เอาขยะออกไปทิ้ง",
        icon: "🗑️",
        dayOfWeek: 2,
        queue: ["m3", "m4", "m1", "m2"],
        currentIndex: 0,
        doneThisWeek: false
      }
    ],
    stats: {
      // เก็บสถิติสะสมรายคนเพื่อปลดล็อก Achievement อัตโนมัติ
      m1: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 },
      m2: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 },
      m3: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 },
      m4: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }
    }
  };
}

// ==========================================
// 4. ฟังก์ชัน Sync ข้อมูล Real-time
// ==========================================
export async function subscribeMonthData(monthKey, callback) {
  const ref = doc(db, "house_months", monthKey);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, createDefaultMonthData(monthKey));
  }
  return onSnapshot(ref, (docSnap) => {
    if (docSnap.exists()) callback(docSnap.data());
  });
}

export async function subscribeHouseGlobal(callback) {
  const ref = doc(db, "house_settings", "global");
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, createDefaultHouseGlobal());
  }
  return onSnapshot(ref, (docSnap) => {
    if (docSnap.exists()) callback(docSnap.data());
  });
}

export async function updateMonthField(monthKey, partialData) {
  const ref = doc(db, "house_months", monthKey);
  await updateDoc(ref, partialData);
}

export async function updateGlobalField(partialData) {
  const ref = doc(db, "house_settings", "global");
  await updateDoc(ref, partialData);
}
