import { GetServerSidePropsContext } from 'next';

// Redirect legacy /bdnc path to /sistemas/bdnc — BDNC is now served
// through the dynamic system page route under "Sistemas de Informação"
export async function getServerSideProps(context: GetServerSidePropsContext) {
  return {
    redirect: {
      destination: '/sistemas/bdnc',
      permanent: true,
    },
  };
}

// Next.js requires a default export even for redirect-only pages
export default function BdncRedirect() {
  return null;
}
