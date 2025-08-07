import HODDashboardClient from "./HODDashboardClient"

export default function HODDashboardPage() {
  const hodName = process.env.HOD_NAME || "Head of Department"
  return <HODDashboardClient hodName={hodName} />
}
