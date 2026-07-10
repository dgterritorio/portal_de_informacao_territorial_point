-- Seeds the ajuda help page content extracted from the existing i18n translations.
-- Content is bilingual: each text field has "pt" (Portuguese) and "en" (English) keys.
INSERT INTO help_page (slug, content_json) VALUES ('ajuda', '{
  "pageTitle": {
    "pt": "Ajuda - PoInT",
    "en": "Help - PoInT"
  },
  "pageDescription": {
    "pt": "Saiba como utilizar o portal PoInT para explorar mapas, dados do observatório e muito mais.",
    "en": "Learn how to use the PoInT portal to explore maps, observatory data, and more."
  },
  "heroTitle": {
    "pt": "Como podemos ajudar?",
    "en": "How can we help you?"
  },
  "heroSubtitle": {
    "pt": "Encontre guias e instruções para tirar o máximo proveito do portal PoInT",
    "en": "Find guides and instructions to make the most of the PoInT portal"
  },
  "contactTitle": {
    "pt": "Precisa de mais ajuda?",
    "en": "Need more help?"
  },
  "contactDescription": {
    "pt": "Se não encontrou o que procurava, por favor contacte a nossa equipa de suporte.",
    "en": "If you could not find what you were looking for, please contact our support team."
  },
  "contactLink": {
    "pt": "Contactar Suporte",
    "en": "Contact Support"
  },
  "contactUrl": {
    "pt": "https://www.dgterritorio.gov.pt/contacts",
    "en": "https://www.dgterritorio.gov.pt/contacts"
  },
  "sections": [
    {
      "id": "mapa",
      "title": {
        "pt": "Mapa Interativo",
        "en": "Interactive Map"
      },
      "icon": "map",
      "items": [
        {
          "id": "mapa-pesquisar",
          "title": {
            "pt": "Como pesquisar no mapa",
            "en": "How to search on the map"
          },
          "content": {
            "pt": "Utilize a <strong>barra de pesquisa</strong> no topo do mapa para encontrar localizações, moradas ou elementos geográficos. A pesquisa suporta <strong>sugestões de autocomplete</strong> enquanto escreve. Pode também pesquisar por <strong>coordenadas</strong> (latitude, longitude) ou nomes de locais específicos. Pressione <kbd>Enter</kbd> para executar a pesquisa ou selecione uma das sugestões.",
            "en": "Use the <strong>search bar</strong> at the top of the map to find locations, addresses, or geographic features. The search supports <strong>autocomplete suggestions</strong> as you type. You can also search by <strong>coordinates</strong> (latitude, longitude) or specific place names. Press <kbd>Enter</kbd> to execute the search or select from the dropdown suggestions."
          }
        },
        {
          "id": "mapa-filtrar",
          "title": {
            "pt": "Como filtrar camadas do mapa",
            "en": "How to filter map layers"
          },
          "content": {
            "pt": "Clique no <strong>botão das camadas</strong> (ícone na barra de ferramentas do mapa) para aceder a diferentes categorias e temas. Pode <strong>ativar ou desativar</strong> camadas específicas para personalizar a visualização. Utilize os <strong>filtros de categoria</strong> para mostrar ou ocultar informação geográfica relacionada. Ajuste a <strong>opacidade</strong> de cada camada usando o controlo deslizante.",
            "en": "Click on the <strong>layers button</strong> (icon in the map toolbar) to access different map categories and themes. You can <strong>enable or disable</strong> specific layers to customize your view. Use the <strong>category filters</strong> to show or hide related geographic information. Adjust layer <strong>opacity</strong> using the slider for each layer."
          }
        },
        {
          "id": "mapa-guardar",
          "title": {
            "pt": "Como guardar as suas localizações favoritas",
            "en": "How to save your favorite locations"
          },
          "content": {
            "pt": "Crie uma <strong>conta gratuita</strong> e inicie sessão para guardar localizações e vistas do mapa nos favoritos. Clique no <strong>ícone de marcador</strong> em qualquer localização para a guardar para acesso rápido. Pode também guardar a <strong>vista atual</strong> do mapa (nível de zoom, posição central, camadas visíveis) como favorito. As suas localizações guardadas podem ser acedidas na página do seu <strong>perfil</strong>.",
            "en": "Create a <strong>free account</strong> and log in to save locations and map views to your favorites. Click the <strong>bookmark icon</strong> on any location to save it for quick access later. You can also save the current <strong>map view</strong> (zoom level, center position, visible layers) as a bookmark. Your saved locations can be accessed from your <strong>profile</strong> page."
          }
        },
        {
          "id": "mapa-navegar",
          "title": {
            "pt": "Como navegar no mapa",
            "en": "How to navigate the map"
          },
          "content": {
            "pt": "Utilize o rato para <strong>deslocar</strong> (clique e arraste), <strong>fazer zoom</strong> (roda do rato ou botões +/-) e <strong>rodar</strong> (clique direito e arraste). Em dispositivos tácteis, utilize <strong>gestos de pinça</strong> para fazer zoom e <strong>deslize</strong> para deslocar. Clique no <strong>botão da bússola</strong> para redefinir a orientação para norte. Use o <strong>modo ecrã inteiro</strong> para uma visualização expandida.",
            "en": "Use your mouse to <strong>pan</strong> (click and drag), <strong>zoom</strong> (scroll wheel or +/- buttons), and <strong>rotate</strong> (right-click and drag). On touch devices, use <strong>pinch gestures</strong> to zoom and <strong>swipe</strong> to pan. Click the <strong>compass button</strong> to reset map orientation to north. Use the <strong>fullscreen button</strong> for an expanded view."
          }
        }
      ]
    },
    {
      "id": "observatorio",
      "title": {
        "pt": "Observatório",
        "en": "Observatory"
      },
      "icon": "observatory",
      "items": [
        {
          "id": "obs-pesquisar",
          "title": {
            "pt": "Como pesquisar indicadores",
            "en": "How to search indicators"
          },
          "content": {
            "pt": "Utilize a <strong>barra de pesquisa</strong> na página do Observatório para encontrar indicadores específicos. Pode pesquisar por <strong>nome do indicador</strong>, <strong>tema</strong> ou <strong>área geográfica</strong>. Os resultados são <strong>atualizados enquanto escreve</strong>. Use aspas para pesquisas de frase exata. Clique num indicador para ver a sua informação detalhada.",
            "en": "Use the <strong>search bar</strong> on the Observatory page to find specific indicators. You can search by <strong>indicator name</strong>, <strong>theme</strong>, or <strong>geographic area</strong>. Results are <strong>updated as you type</strong>. Use quotes for exact phrase searches. Click on an indicator to view its detailed information."
          }
        },
        {
          "id": "obs-filtrar",
          "title": {
            "pt": "Como filtrar indicadores",
            "en": "How to filter indicators"
          },
          "content": {
            "pt": "Utilize as <strong>opções de filtro</strong> para reduzir os indicadores por <strong>tema</strong> (demografia, economia, ambiente, territorial), <strong>região</strong> (níveis NUTS: país, região, distrito, município) e <strong>período de tempo</strong>. Clique no <strong>ícone de filtro</strong> para ver as opções disponíveis e <strong>aplique múltiplos filtros</strong> simultaneamente. Limpe os filtros usando o botão \"Limpar tudo\".",
            "en": "Use the <strong>filter options</strong> to narrow down indicators by <strong>theme</strong> (demographics, economy, environment, territorial), <strong>region</strong> (NUTS levels: country, region, district, municipality), and <strong>time period</strong>. Click on the <strong>filter icon</strong> to see available options and <strong>apply multiple filters simultaneously</strong>. Clear filters using the \"Clear all\" button."
          }
        },
        {
          "id": "obs-guardar",
          "title": {
            "pt": "Como guardar indicadores",
            "en": "How to save indicators"
          },
          "content": {
            "pt": "<strong>Registe-se</strong> e inicie sessão para guardar indicadores no seu painel pessoal. Clique no <strong>ícone de guardar/marcador</strong> junto de qualquer indicador para o adicionar à sua coleção. Os indicadores guardados podem ser <strong>comparados</strong> lado a lado e <strong>analisados em conjunto</strong>. Aceda aos seus indicadores guardados na página do seu <strong>perfil</strong> em \"Indicadores Guardados\".",
            "en": "<strong>Register</strong> and log in to save indicators to your personal dashboard. Click the <strong>save/bookmark icon</strong> next to any indicator to add it to your collection. Saved indicators can be <strong>compared</strong> side by side and <strong>analyzed together</strong>. Access your saved indicators from your <strong>profile</strong> page under \"Saved Indicators\"."
          }
        },
        {
          "id": "obs-indicadores",
          "title": {
            "pt": "Compreender os indicadores",
            "en": "Understanding indicators"
          },
          "content": {
            "pt": "Cada indicador inclui uma <strong>visualização detalhada</strong> com <strong>gráficos</strong> (linha, barra, circular), <strong>mapas</strong> (coropletos) e <strong>dados estatísticos</strong> (tabelas). Pode alterar o <strong>tipo de visualização</strong>, selecionar <strong>diferentes regiões</strong> e <strong>exportar dados</strong> em vários formatos incluindo <strong>CSV</strong> e <strong>PDF</strong>. Use a funcionalidade de <strong>comparar</strong> para visualizar múltiplos indicadores em conjunto.",
            "en": "Each indicator includes a <strong>detailed view</strong> with <strong>charts</strong> (line, bar, pie), <strong>maps</strong> (choropleth), and <strong>statistical data</strong> (tables). You can change the <strong>visualization type</strong>, select <strong>different regions</strong>, and <strong>export data</strong> in various formats including <strong>CSV</strong> and <strong>PDF</strong>. Use the <strong>compare</strong> feature to view multiple indicators together."
          }
        }
      ]
    },
    {
      "id": "sistemas",
      "title": {
        "pt": "Sistemas de Informação",
        "en": "Information Systems"
      },
      "icon": "systems",
      "items": [
        {
          "id": "sistemas-snig",
          "title": {
            "pt": "SNIG - Sistema Nacional de Informação Geográfica",
            "en": "SNIG - National Geographic Information System"
          },
          "content": {
            "pt": "O <strong>SNIG</strong> é a infraestrutura nacional para partilha de dados geográficos em Portugal. Fornece <strong>acesso a dados geoespaciais oficiais</strong>, catálogo de metadados e serviços web (WMS, WFS, WCS). Visite o portal SNIG para <strong>explorar e descarregar</strong> conjuntos de dados geográficos, ver capacidades dos serviços e aceder a documentação técnica.",
            "en": "<strong>SNIG</strong> is the national infrastructure for geographic data sharing in Portugal. It provides <strong>access to official geospatial data</strong>, metadata catalog, and web services (WMS, WFS, WCS). Visit the SNIG portal to <strong>explore and download</strong> geographic datasets, view service capabilities, and access technical documentation."
          }
        },
        {
          "id": "sistemas-snit",
          "title": {
            "pt": "SNIT - Sistema Nacional de Informação Territorial",
            "en": "SNIT - National Territorial Information System"
          },
          "content": {
            "pt": "O <strong>SNIT</strong> agrega e divulga informação de planeamento territorial dos municípios e regiões. Inclui <strong>planos diretores municipais</strong> (PDM), <strong>planos regionais</strong> e outros <strong>instrumentos de gestão territorial</strong>. Aceda para <strong>consultar documentos oficiais de planeamento</strong>, ver classificações de uso do solo e compreender regulamentos de zonamento para áreas específicas.",
            "en": "<strong>SNIT</strong> aggregates and disseminates territorial planning information from municipalities and regions. It includes <strong>municipal master plans</strong> (PDM), <strong>regional plans</strong>, and other <strong>planning instruments</strong>. Access it to <strong>consult official planning documents</strong>, view land use classifications, and understand zoning regulations for specific areas."
          }
        },
        {
          "id": "sistemas-snic",
          "title": {
            "pt": "SNIC - Sistema Nacional de Informação Cadastral",
            "en": "SNIC - National Cadastral Information System"
          },
          "content": {
            "pt": "O <strong>SNIC</strong> fornece acesso a informação cadastral e dados de propriedade. Integra dados de várias fontes para proporcionar uma <strong>visão abrangente do solo e propriedade</strong> em Portugal. Utilize-o para <strong>verificar limites de propriedade</strong>, informação de titularidade e identificadores de parcelas. O acesso está disponível através do portal SNIC dedicado.",
            "en": "<strong>SNIC</strong> provides access to cadastral information and property data. It integrates data from various sources to provide a <strong>comprehensive view of land and property</strong> in Portugal. Use it to <strong>verify property boundaries</strong>, ownership information, and parcel identifiers. Access is available through the dedicated SNIC portal."
          }
        },
        {
          "id": "sistemas-smos",
          "title": {
            "pt": "SMOS - Sistema de Monitorização de Ocupação do Solo",
            "en": "SMOS - Land Cover Monitoring System"
          },
          "content": {
            "pt": "O <strong>SMOS</strong> fornece dados detalhados de solos e uso do solo para Portugal. Aceda a <strong>mapas de solos</strong>, <strong>classificações de uso do solo</strong> (COS, Carta de Uso e Ocupação do Solo) e informação geográfica relacionada. É útil para fins <strong>agrícolas</strong>, <strong>ambientais</strong> e de <strong>planeamento urbano</strong>. Os dados podem ser visualizados interativamente ou descarregados.",
            "en": "<strong>SMOS</strong> provides detailed soil and land use data for Portugal. Access <strong>soil maps</strong>, <strong>land use classifications</strong> (COS, Carta de Uso e Ocupação do Solo), and related geographic information. It is useful for <strong>agricultural</strong>, <strong>environmental</strong>, and <strong>urban planning</strong> purposes. Data can be viewed interactively or downloaded."
          }
        },
        {
          "id": "sistemas-bndc",
          "title": {
            "pt": "BNDC - Base Nacional de Dados Cartográficos",
            "en": "BNDC - National Spatial Data Infrastructure"
          },
          "content": {
            "pt": "Utilize a <strong>BNDC</strong> para <strong>descobrir e aceder</strong> a recursos geoespaciais normalizados, ver metadados e compreender a qualidade dos dados. A conformidade com a <strong>BNDC</strong> garante que os dados podem ser partilhados entre diferentes sistemas.",
            "en": "<strong>BNDC</strong> is the framework that organizes and standardizes spatial data in Portugal. It ensures <strong>interoperability</strong> between different geographic datasets and services. Use it to <strong>discover and access</strong> standardized geospatial resources, view metadata, and understand data quality. BNDC compliance ensures data can be shared across different systems."
          }
        }
      ]
    },
    {
      "id": "perfil",
      "title": {
        "pt": "Perfil e Alertas",
        "en": "Profile and Alerts"
      },
      "icon": "profile",
      "items": [
        {
          "id": "perfil-alertas",
          "title": {
            "pt": "Como configurar alertas",
            "en": "How to configure alerts"
          },
          "content": {
            "pt": "Inicie sessão na sua conta e aceda às <strong>definições do perfil</strong> para configurar alertas. Pode configurar <strong>notificações</strong> para indicadores específicos, regiões ou palavras-chave. Escolha como deseja receber os alertas: <strong>por email</strong> (com definições de frequência: diária, semanal, instantânea), <strong>por SMS</strong> ou <strong>através do portal</strong> (ícone de sino de notificação). Controle os alertas ativos na secção \"Os Meus Alertas\".",
            "en": "Log in to your account and go to your <strong>profile settings</strong> to configure alerts. You can set up <strong>notifications</strong> for specific indicators, regions, or keywords. Choose how you want to receive alerts: <strong>by email</strong> (with frequency settings: daily, weekly, instant), <strong>by SMS</strong>, or <strong>through the portal</strong> (notification bell icon). Manage active alerts in \"My Alerts\" section."
          }
        },
        {
          "id": "perfil-configurar",
          "title": {
            "pt": "Como configurar o seu perfil",
            "en": "How to configure your profile"
          },
          "content": {
            "pt": "Aceda ao seu perfil clicando no seu <strong>nome ou avatar</strong>. Pode atualizar a sua <strong>informação pessoal</strong>, alterar a sua <strong>palavra-passe</strong> e gerir as suas <strong>preferências</strong>. Defina o seu <strong>idioma preferido</strong> (Português/Inglês) e <strong>definições de notificação</strong>. Adicione uma <strong>foto de perfil</strong> e configure as suas <strong>definições de privacidade</strong> para controlar que informação é visível.",
            "en": "Access your profile by clicking on your <strong>name or avatar</strong>. You can update your <strong>personal information</strong>, change your <strong>password</strong>, and manage your <strong>preferences</strong>. Set your <strong>preferred language</strong> (Portuguese/English) and <strong>notification settings</strong>. Add a <strong>profile picture</strong> and configure your <strong>privacy settings</strong> to control what information is visible."
          }
        },
        {
          "id": "perfil-favoritos",
          "title": {
            "pt": "Como gerir os favoritos",
            "en": "How to manage favorites"
          },
          "content": {
            "pt": "Aceda aos seus <strong>favoritos guardados</strong> na página do perfil. Pode <strong>organizar favoritos</strong> em coleções ou pastas, adicionar <strong>notas pessoais</strong> a cada item e <strong>partilhar</strong> coleções com outros. <strong>Exporte</strong> os seus favoritos como CSV ou PDF. Remova quaisquer itens guardados clicando no <strong>botão de remover/eliminar</strong>. Use <strong>operações em massa</strong> para selecionar e gerir múltiplos itens de uma só vez.",
            "en": "Access your <strong>saved favorites</strong> from your profile page. You can <strong>organize favorites</strong> into collections or folders, add <strong>personal notes</strong> to each item, and <strong>share</strong> collections with others. <strong>Export</strong> your favorites as CSV or PDF. Remove any saved items by clicking the <strong>remove/delete button</strong>. Use <strong>bulk operations</strong> to select and manage multiple items at once."
          }
        }
      ]
    }
  ]
}');
