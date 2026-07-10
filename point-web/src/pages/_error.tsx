import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { NextPageContext } from 'next';

interface ErrorPageProps {
  statusCode?: number;
}

export default function ErrorPage({ statusCode }: ErrorPageProps) {
  const isNotFound = statusCode === 404;
  const title = isNotFound ? 'Página não encontrada' : 'Ocorreu um erro';
  const message = isNotFound
    ? 'A página que procura não existe ou foi movida.'
    : 'Ocorreu um erro no servidor. Por favor, tente novamente mais tarde.';

  return (
    <>
      <Head>
        <title>
          {statusCode ? `${statusCode} - ` : ''}
          {title} | PoInT
        </title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="flex flex-col min-h-screen bg-white items-center justify-center px-4 py-20">
        <div className="text-center max-w-md">
          <p
            className={`font-heading text-9xl font-black leading-none select-none ${
              isNotFound ? 'text-primary-600' : 'text-red-500'
            }`}
          >
            {statusCode ?? 'Erro'}
          </p>
          <div
            className={`mt-1 h-1 w-24 mx-auto rounded-full ${
              isNotFound ? 'bg-primary-200' : 'bg-red-200'
            }`}
          />
          <h1 className="mt-6 text-2xl font-bold text-gray-900">{title}</h1>
          <p className="mt-3 text-base text-gray-700">{message}</p>
          <Link
            href="/"
            className="mt-8 inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
            Voltar ao início
          </Link>
        </div>
      </div>
    </>
  );
}

ErrorPage.getInitialProps = ({ res, err }: NextPageContext) => {
  const statusCode = res ? res.statusCode : err ? (err as any).statusCode : 404;
  return { statusCode };
};

