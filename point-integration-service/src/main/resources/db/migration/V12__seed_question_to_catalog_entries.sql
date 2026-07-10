-- V12: Add sample question values to catalog entries
-- The question field is used for search indexing but not displayed to users

-- Update Portuguese entries with sample questions
UPDATE catalog_entries SET question = 'Quero aceder ao sistema de informação geográfica nacional' WHERE search_term = 'SNIG - Sistema Nacional de Informação Geográfica' AND language = 'pt';
UPDATE catalog_entries SET question = 'Onde posso ver mapas interativos de Portugal?' WHERE search_term = 'Visualizador de Mapas Interativo' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero pesquisar e descarregar dados geográficos' WHERE search_term = 'Catálogo de Dados Geográficos' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero consultar estatísticas de ordenamento do território' WHERE search_term = 'OOTU - Observatório do Ordenamento do Território e Urbanismo' AND language = 'pt';
UPDATE catalog_entries SET question = 'Preciso de dados estatísticos sobre uso do solo' WHERE search_term = 'Estatísticas Territoriais' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero ver dados sobre população e densidade' WHERE search_term = 'Indicadores Demográficos' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero consultar o PDM mais recente do meu município' WHERE search_term = 'PDM - Planos Diretores Municipais' AND language = 'pt';
UPDATE catalog_entries SET question = 'Como posso aceder aos planos regionais?' WHERE search_term = 'PROT - Planos Regionais de Ordenamento do Território' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quais são os instrumentos de gestão territorial disponíveis?' WHERE search_term = 'Instrumentos de Gestão Territorial' AND language = 'pt';
UPDATE catalog_entries SET question = 'Preciso de informação sobre licenciamento urbanístico' WHERE search_term = 'Licenciamento Urbanístico' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero consultar informação cadastral de um terreno' WHERE search_term = 'Cadastro Predial' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero ver as áreas classificadas da Rede Natura' WHERE search_term = 'Rede Natura 2000' AND language = 'pt';
UPDATE catalog_entries SET question = 'Onde posso encontrar informação sobre áreas protegidas?' WHERE search_term = 'Áreas Protegidas' AND language = 'pt';
UPDATE catalog_entries SET question = 'Preciso de consultar legislação sobre ordenamento do território' WHERE search_term = 'Legislação Territorial' AND language = 'pt';
UPDATE catalog_entries SET question = 'Onde encontro as normas técnicas da DGT?' WHERE search_term = 'Normas Técnicas' AND language = 'pt';
UPDATE catalog_entries SET question = 'Quero aceder às publicações técnicas da DGT' WHERE search_term = 'Publicações DGT' AND language = 'pt';

-- Update English entries with sample questions
UPDATE catalog_entries SET question = 'I want to access the national geographic information system' WHERE search_term = 'SNIG - National Geographic Information System' AND language = 'en';
UPDATE catalog_entries SET question = 'Where can I view interactive maps of Portugal?' WHERE search_term = 'Interactive Map Viewer' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to search and download geographic data' WHERE search_term = 'Geographic Data Catalog' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to consult territorial planning statistics' WHERE search_term = 'OOTU - Territorial Planning and Urbanism Observatory' AND language = 'en';
UPDATE catalog_entries SET question = 'I need statistical data on land use' WHERE search_term = 'Territorial Statistics' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to see population and density data' WHERE search_term = 'Demographic Indicators' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to consult the most recent PDM of my municipality' WHERE search_term = 'PDM - Municipal Master Plans' AND language = 'en';
UPDATE catalog_entries SET question = 'How can I access regional plans?' WHERE search_term = 'PROT - Regional Territorial Planning Plans' AND language = 'en';
UPDATE catalog_entries SET question = 'What territorial management instruments are available?' WHERE search_term = 'Territorial Management Instruments' AND language = 'en';
UPDATE catalog_entries SET question = 'I need information about urban licensing' WHERE search_term = 'Urban Licensing' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to consult cadastral information for a property' WHERE search_term = 'Property Cadastre' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to see the classified areas of the Natura Network' WHERE search_term = 'Natura 2000 Network' AND language = 'en';
UPDATE catalog_entries SET question = 'Where can I find information about protected areas?' WHERE search_term = 'Protected Areas' AND language = 'en';
UPDATE catalog_entries SET question = 'I need to consult legislation on territorial planning' WHERE search_term = 'Territorial Legislation' AND language = 'en';
UPDATE catalog_entries SET question = 'Where can I find the DGT technical standards?' WHERE search_term = 'Technical Standards' AND language = 'en';
UPDATE catalog_entries SET question = 'I want to access DGT technical publications' WHERE search_term = 'DGT Publications' AND language = 'en';

