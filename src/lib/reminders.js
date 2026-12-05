function timeParts(value) {
  const [hours, minutes] = String(value).split(':').map(Number)
  return { hours, minutes }
}

function weeklySchedule(reminder, now) {
  const { hours, minutes } = timeParts(reminder.time)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const daysFromMonday = (today.getDay() + 6) % 7
  const monday = new Date(today)
  monday.setDate(today.getDate() - daysFromMonday)
  const scheduled = new Date(monday)
  scheduled.setDate(monday.getDate() + reminder.weekday - 1)
  scheduled.setHours(hours, minutes, 0, 0)
  return scheduled
}

function monthlySchedule(reminder, now) {
  const { hours, minutes } = timeParts(reminder.time)
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    Math.min(reminder.monthday, lastDay),
    hours,
    minutes,
    0,
    0,
  )
}

export function dueReminder(pocket, now = new Date()) {
  const reminder = pocket.reminder
  if (!reminder || reminder.frequency === 'off') return null

  const scheduled =
    reminder.frequency === 'weekly'
      ? weeklySchedule(reminder, now)
      : monthlySchedule(reminder, now)
  if (!Number.isFinite(scheduled.getTime()) || now < scheduled) return null

  const lastNotified = Date.parse(reminder.lastNotifiedAt)
  if (Number.isFinite(lastNotified) && lastNotified >= scheduled.getTime()) return null

  return {
    pocketId: pocket.id,
    at: scheduled.toISOString(),
    message: `Waktunya mengisi ${pocket.name}.`,
  }
}
