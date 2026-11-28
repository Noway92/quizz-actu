import { PageQuiz } from "@/components/PageQuiz";

export const revalidate = 300;

export default async function QuizDuJour({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  return <PageQuiz date={date} />;
}
