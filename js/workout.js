import { seededIndex } from './utils.js';

const BASE_WEEK = [
  { day: 'MONDAY', title: 'Upper Body', duration: '20–25 min', difficulty: 'Beginner', exercises: [{ name: 'Wall push-up', dose: '2 × 8 reps', rest: '45 sec', how: 'Keep the body straight and move slowly.' }, { name: 'Arm circles', dose: '2 × 30 sec', rest: '30 sec', how: 'Use a comfortable range of motion.' }, { name: 'Bird dog', dose: '2 × 8 each side', rest: '45 sec', how: 'Keep hips level and move with control.' }] },
  { day: 'TUESDAY', title: 'Walking / Cardio', duration: '20–30 min', difficulty: 'Easy', exercises: [{ name: 'Comfortable walk', dose: '15–20 min', rest: 'As needed', how: 'Maintain a pace where conversation is still possible.' }, { name: 'Gentle calf stretch', dose: '2 × 20 sec', rest: '20 sec', how: 'Avoid bouncing or forcing the stretch.' }] },
  { day: 'WEDNESDAY', title: 'Mobility', duration: '15–20 min', difficulty: 'Easy', exercises: [{ name: 'Cat-cow', dose: '2 × 8 reps', rest: '30 sec', how: 'Move gently with your breathing.' }, { name: 'Hip hinge drill', dose: '2 × 10 reps', rest: '30 sec', how: 'Keep the spine neutral and push hips back.' }, { name: 'Shoulder mobility', dose: '2 × 8 reps', rest: '30 sec', how: 'Use a pain-free range.' }] },
  { day: 'THURSDAY', title: 'Core', duration: '15–20 min', difficulty: 'Beginner', exercises: [{ name: 'Dead bug', dose: '2 × 8 each side', rest: '45 sec', how: 'Keep your lower back comfortable and controlled.' }, { name: 'Knee plank', dose: '2 × 15 sec', rest: '45 sec', how: 'Keep shoulders over elbows and breathe steadily.' }] },
  { day: 'FRIDAY', title: 'Full Body', duration: '20–25 min', difficulty: 'Beginner', exercises: [{ name: 'Chair squat', dose: '2 × 10 reps', rest: '45 sec', how: 'Sit back toward a stable chair and stand with control.' }, { name: 'Incline push-up', dose: '2 × 8 reps', rest: '45 sec', how: 'Use a secure elevated surface.' }, { name: 'Glute bridge', dose: '2 × 10 reps', rest: '45 sec', how: 'Lift hips without arching the lower back.' }] },
  { day: 'SATURDAY', title: 'Light Activity', duration: '15–30 min', difficulty: 'Easy', exercises: [{ name: 'Easy walk or cycling', dose: '15–30 min', rest: 'As needed', how: 'Choose an activity you enjoy and keep it comfortable.' }] },
  { day: 'SUNDAY', title: 'Rest', duration: 'Recovery', difficulty: 'Rest', exercises: [{ name: 'Recovery check-in', dose: '5 min', rest: '—', how: 'Reflect on energy, sleep, and how your body feels.' }] }
];

export function getWeeklyWorkoutPlan(weekNumber = 1) {
  const variant = seededIndex(`workout-${weekNumber}`, 3);
  const plans = [BASE_WEEK, BASE_WEEK.map(day => ({ ...day, duration: day.duration === 'Recovery' ? 'Recovery' : day.duration.replace('20', '22') })), [...BASE_WEEK].reverse().map((day, index) => ({ ...day, day: ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'][index] }))];
  return { weekNumber, theme: ['FOUNDATION WEEK', 'MOMENTUM WEEK', 'RECOVERY WEEK'][variant], focus: ['Technique and consistency', 'Build a steady routine', 'Move gently and recover'][variant], days: plans[variant], source: 'Local workout library' };
}
