import React, { useEffect, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { GetServerSidePropsContext } from 'next';
import { useAuth } from '@/contexts/AuthContext';
import { CatalogEntryList } from '@/components/admin/CatalogEntryList';
import { CatalogEntryEditor } from '@/components/admin/CatalogEntryEditor';
import { CatalogEntryViewer } from '@/components/admin/CatalogEntryViewer';
import { RichCatalogEntry } from '@/lib/catalogApi';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { getI18nProps } from '@/lib/i18n';

type ViewMode = 'list' | 'view' | 'edit' | 'create';

export default function AdminCatalogPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const { id, mode } = router.query;
  const entryId = id ? parseInt(id as string, 10) : null;

  let viewMode: ViewMode = 'list';
  if (mode === 'new') viewMode = 'create';
  else if (entryId !== null && mode === 'edit') viewMode = 'edit';
  else if (entryId !== null) viewMode = 'view';

  // Redirect if not ADMIN
  useEffect(() => {
    if (!isLoading && (!user || !user.roles?.includes('ADMIN'))) {
      router.replace('/');
    }
  }, [user, isLoading, router]);

  const navigate = useCallback((path: string) => {
    router.push(path);
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600" />
          <p className="text-gray-600 text-sm">A carregar...</p>
        </div>
      </div>
    );
  }

  if (!user?.roles?.includes('ADMIN')) return null;

  const breadcrumbLabel: Record<ViewMode, string | null> = {
    list: null,
    create: 'Nova entrada',
    view: `Entrada #${entryId}`,
    edit: `Editar entrada #${entryId}`,
  };

  return (
    <>
      <Head>
        <title>Catálogo - Administração - PoInT</title>
        <meta name="description" content="Gestão do catálogo de entradas - Painel de administração" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-gray-50">
        <AgoraHeader />

        {/* Admin header bar */}
        <div className="bg-gray-900 text-white px-6 py-3 flex items-center gap-3 mt-[72px] border-b border-gray-700">
          <span className="bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded">ADMIN</span>
          <button
            onClick={() => navigate('/admin/catalog')}
            className="text-gray-300 text-sm hover:text-white transition-colors"
          >
            Gestão do Catálogo
          </button>
          {breadcrumbLabel[viewMode] && (
            <>
              <span className="text-gray-500 text-sm">›</span>
              <span className="text-gray-300 text-sm">{breadcrumbLabel[viewMode]}</span>
            </>
          )}
        </div>

        <main id="main-content" className="flex-grow">

          {viewMode === 'list' && (
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <CatalogEntryList
                onView={id => navigate(`/admin/catalog?id=${id}`)}
                onEdit={id => navigate(`/admin/catalog?id=${id}&mode=edit`)}
                onCreate={() => navigate('/admin/catalog?mode=new')}
              />
            </div>
          )}

          {viewMode === 'view' && entryId !== null && (
            <CatalogEntryViewer
              entryId={entryId}
              onEdit={() => navigate(`/admin/catalog?id=${entryId}&mode=edit`)}
              onBack={() => navigate('/admin/catalog')}
            />
          )}

          {(viewMode === 'edit' || viewMode === 'create') && (
            <CatalogEntryEditor
              entryId={viewMode === 'edit' ? entryId : null}
              onClose={() => navigate(
                viewMode === 'edit' && entryId !== null
                  ? `/admin/catalog?id=${entryId}`
                  : '/admin/catalog'
              )}
              onSaved={(entry: RichCatalogEntry) => navigate(`/admin/catalog?id=${entry.id}`)}
            />
          )}

        </main>

        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getI18nProps(context);
}
