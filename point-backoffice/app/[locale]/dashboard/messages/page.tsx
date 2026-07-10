import { redirect } from 'next/navigation';

export default function MessagesPage({ params }: { params: { locale: string } }) {
  redirect(`/${params.locale}/dashboard/messages/send`);
}
