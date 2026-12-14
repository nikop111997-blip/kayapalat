import ApplicationForm from "@/component/ApplicationForm";


export const metadata = {
  title: "Private Wellness Business Strategy Call — Application",
  description: "Apply for a complimentary private Wellness Business Strategy Call.",
};

export default function ApplyPage() {
  // Point privacyUrl at your approved privacy notice before launch.
  return <ApplicationForm privacyUrl="/privacy" />;
}