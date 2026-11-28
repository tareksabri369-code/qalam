import { Link } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { AppText } from '@/components/AppText';

export default function NotFound() {
  return (
    <Screen header={<Header title="الصفحة غير موجودة" />}>
      <AppText center>عذرًا، هذه الصفحة غير موجودة.</AppText>
      <Link href="/" style={{ marginTop: 16, textAlign: 'center' }}>
        <AppText variant="label" center>
          العودة للرئيسية
        </AppText>
      </Link>
    </Screen>
  );
}
