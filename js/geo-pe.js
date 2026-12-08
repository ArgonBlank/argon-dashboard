/* =====================================================================
   ARGON · Base Geográfica de Pernambuco, Cidades e Bairros (Filial Caruaru)
   Fornece coordenadas reais para cidades e bairros + dispersão determinística
   por cliente para visualização nítida no Mapa Territorial.
   ===================================================================== */
window.ARGON_GEO = (() => {
  'use strict';

  const FILIAL_CARUARU = {
    nome: 'Filial Caruaru · ARGON',
    lat: -8.2833,
    lng: -35.9761
  };

  const norm = s => String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Coordenadas reais [lat, lng, nomeFormatado] — Pernambuco (185+ municípios) e cidades extras
  const CIDADES = {
    'CARUARU': [-8.2833, -35.9761, 'Caruaru'],
    'CARURAU': [-8.2833, -35.9761, 'Caruaru'],
    'SANTA CRUZ DO CAPIBARIBE': [-7.9577, -36.2053, 'Santa Cruz do Capibaribe'],
    'TORITAMA': [-8.0067, -36.0566, 'Toritama'],
    'SURUBIM': [-7.8325, -35.7547, 'Surubim'],
    'GARANHUNS': [-8.8907, -36.4966, 'Garanhuns'],
    'BEZERROS': [-8.2348, -35.7879, 'Bezerros'],
    'GRAVATA': [-8.2016, -35.5653, 'Gravatá'],
    'PESQUEIRA': [-8.3586, -36.6964, 'Pesqueira'],
    'BELO JARDIM': [-8.3358, -36.4242, 'Belo Jardim'],
    'TAQUARITINGA DO NORTE': [-7.9033, -36.0442, 'Taquaritinga do Norte'],
    'SAO BENTO DO UNA': [-8.5225, -36.4442, 'São Bento do Una'],
    'AGRESTINA': [-8.4581, -35.9450, 'Agrestina'],
    'RIACHO DAS ALMAS': [-8.1369, -35.8567, 'Riacho das Almas'],
    'LAJEDO': [-8.6636, -36.3200, 'Lajedo'],
    'BUIQUE': [-8.6231, -37.1558, 'Buíque'],
    'SAO CAITANO': [-8.3278, -36.1372, 'São Caitano'],
    'SAO CAETANO': [-8.3278, -36.1372, 'São Caitano'],
    'BOM CONSELHO': [-9.1694, -36.6819, 'Bom Conselho'],
    'ALTINHO': [-8.4894, -36.0592, 'Altinho'],
    'VERTENTES': [-7.9031, -35.9869, 'Vertentes'],
    'CUPIRA': [-8.6175, -35.9497, 'Cupira'],
    'BONITO': [-8.4703, -35.7286, 'Bonito'],
    'ARCOVERDE': [-8.4192, -37.0539, 'Arcoverde'],
    'BOM JARDIM': [-7.7958, -35.5872, 'Bom Jardim'],
    'TUPANATINGA': [-8.7536, -37.3397, 'Tupanatinga'],
    'JUREMA': [-8.7186, -36.1353, 'Jurema'],
    'ITAIBA': [-8.9472, -37.4231, 'Itaíba'],
    'FREI MIGUELINHO': [-7.9436, -35.9106, 'Frei Miguelinho'],
    'SERRA TALHADA': [-7.9919, -38.2981, 'Serra Talhada'],
    'BREJO DA MADRE DE DEUS': [-8.1458, -36.3711, 'Brejo da Madre de Deus'],
    'AGUAS BELAS': [-9.1114, -37.1231, 'Águas Belas'],
    'LIMOEIRO': [-7.8747, -35.4503, 'Limoeiro'],
    'OROBO': [-7.7450, -35.6022, 'Orobó'],
    'JATAUBA': [-7.9839, -36.4936, 'Jataúba'],
    'POCAO': [-8.1864, -36.7050, 'Poção'],
    'PEDRA': [-8.4972, -36.9403, 'Pedra'],
    'VENTUROSA': [-8.5758, -36.8794, 'Venturosa'],
    'CACHOEIRINHA': [-8.4867, -36.2336, 'Cachoeirinha'],
    'JOAO ALFREDO': [-7.8561, -35.5883, 'João Alfredo'],
    'CAMOCIM DE SAO FELIX': [-8.3586, -35.7647, 'Camocim de São Félix'],
    'FEIRA NOVA': [-7.9511, -35.3889, 'Feira Nova'],
    'CHA GRANDE': [-8.2383, -35.4622, 'Chã Grande'],
    'SAO JOAQUIM DO MONTE': [-8.4328, -35.8047, 'São Joaquim do Monte'],
    'IATI': [-9.0461, -36.8469, 'Iati'],
    'CAETES': [-8.7731, -36.6231, 'Caetés'],
    'MACAPARANA': [-7.5547, -35.4533, 'Macaparana'],
    'SAO VICENTE FERRER': [-7.5908, -35.4911, 'São Vicente Férrer'],
    'MACHADOS': [-7.6858, -35.5150, 'Machados'],
    'AFOGADOS DA INGAZEIRA': [-7.7508, -37.6392, 'Afogados da Ingazeira'],
    'SERTANIA': [-8.0736, -37.2644, 'Sertânia'],
    'SANTA MARIA DO CAMBUCA': [-7.8286, -35.8819, 'Santa Maria do Cambucá'],
    'PASSIRA': [-7.9978, -35.5819, 'Passira'],
    'BARRA DE GUABIRABA': [-8.4194, -35.6611, 'Barra de Guabiraba'],
    'PANELAS': [-8.6639, -36.0119, 'Panelas'],
    'IBIRAJUBA': [-8.5806, -36.1753, 'Ibirajuba'],
    'SAO JOAO': [-8.8758, -36.3669, 'São João'],
    'ALAGOINHA': [-8.4664, -36.7758, 'Alagoinha'],
    'JUPI': [-8.7117, -36.4150, 'Jupi'],
    'BREJAO': [-9.0303, -36.5689, 'Brejão'],
    'LAGOA DO OURO': [-9.1264, -36.4606, 'Lagoa do Ouro'],
    'SANHARO': [-8.3611, -36.5656, 'Sanharó'],
    'SAO JOSE DO BELMONTE': [-7.8614, -38.7594, 'São José do Belmonte'],
    'CAPOEIRAS': [-8.7347, -36.6272, 'Capoeiras'],
    'CORRENTES': [-9.1286, -36.3303, 'Correntes'],
    'CANHOTINHO': [-8.8825, -36.1903, 'Canhotinho'],
    'TEREZINHA': [-9.0558, -36.6214, 'Terezinha'],
    'CUMARU': [-8.0064, -35.6969, 'Cumaru'],
    'SAIRE': [-8.3278, -35.7061, 'Sairé'],
    'FLORES': [-7.8669, -37.9711, 'Flores'],
    'JUCATI': [-8.7058, -36.4892, 'Jucati'],
    'SANTA CRUZ DA BAIXA VERDE': [-7.8219, -38.1536, 'Santa Cruz da Baixa Verde'],
    'BELEM DE MARIA': [-8.6228, -35.8419, 'Belém de Maria'],
    'SALOA': [-8.9742, -36.6850, 'Saloá'],
    'QUIPAPA': [-8.8278, -36.0117, 'Quipapá'],
    'RECIFE': [-8.0476, -34.8770, 'Recife'],
    'CASINHAS': [-7.7417, -35.7206, 'Casinhas'],
    'ANGELIM': [-8.8903, -36.2836, 'Angelim'],
    'LAGOA DOS GATOS': [-8.6581, -35.9006, 'Lagoa dos Gatos'],
    'PARANATAMA': [-8.9219, -36.6556, 'Paranatama'],
    'TABIRA': [-7.5906, -37.5394, 'Tabira'],
    'VERTENTE DO LERIO': [-7.7753, -35.8506, 'Vertente do Lério'],
    'CARNAIBA': [-7.8053, -37.7939, 'Carnaíba'],
    'CUSTODIA': [-8.0875, -37.6431, 'Custódia'],
    'CARPINA': [-7.8492, -35.2547, 'Carpina'],
    'TRIUNFO': [-7.8381, -38.1017, 'Triunfo'],
    'SALGADINHO': [-7.9344, -35.6458, 'Salgadinho'],
    'SAO BENEDITO DO SUL': [-8.8136, -35.9519, 'São Benedito do Sul'],
    'TACAIMBO': [-8.3106, -36.2906, 'Tacaimbó'],
    'CALCADO': [-8.7397, -36.3372, 'Calçado'],
    'LAGOA DO CARRO': [-7.8453, -35.3189, 'Lagoa do Carro'],
    'PALMEIRINA': [-9.0019, -36.3264, 'Palmeirina'],
    'GOIANA': [-7.5606, -35.0025, 'Goiana'],
    'SANTA TEREZINHA': [-7.3772, -37.4800, 'Santa Terezinha'],
    'SAO JOSE DO EGITO': [-7.4789, -37.2742, 'São José do Egito'],
    'PETROLINA': [-9.3891, -40.5027, 'Petrolina'],
    'PRIMAVERA': [-8.3489, -35.3442, 'Primavera'],
    'CONDADO': [-7.5858, -35.1061, 'Condado'],
    'JABOATAO DOS GUARARAPES': [-8.1128, -35.0150, 'Jaboatão dos Guararapes'],
    'IGUARACI': [-7.8347, -37.5150, 'Iguaracy'],
    'IGUARACY': [-7.8347, -37.5150, 'Iguaracy'],
    'CABO DE SANTO AGOSTINHO': [-8.2869, -35.0358, 'Cabo de Santo Agostinho'],
    'SANTA CRUZ': [-8.2406, -40.3358, 'Santa Cruz'],
    'SAO LOURENCO DA MATA': [-8.0022, -35.0183, 'São Lourenço da Mata'],
    'IPOJUCA': [-8.3989, -35.0639, 'Ipojuca'],
    // Extras de Pernambuco para 2025/2026
    'OLINDA': [-8.0089, -34.8553, 'Olinda'],
    'PAULISTA': [-7.9408, -34.8731, 'Paulista'],
    'CAMARAGIBE': [-8.0222, -34.9783, 'Camaragibe'],
    'VITORIA DE SANTO ANTAO': [-8.1181, -35.2914, 'Vitória de Santo Antão'],
    'IGARASSU': [-7.8342, -34.9061, 'Igarassu'],
    'ABREU E LIMA': [-7.9117, -34.9028, 'Abreu e Lima'],
    'PALMARES': [-8.6833, -35.5917, 'Palmares'],
    'ESCADA': [-8.3592, -35.2236, 'Escada'],
    'RIBEIRAO': [-8.5144, -35.3778, 'Ribeirão'],
    'CATENDE': [-8.6669, -35.7164, 'Catende'],
    'PAUDALHO': [-7.8967, -35.1744, 'Paudalho'],
    'TIMBAUBA': [-7.5053, -35.3183, 'Timbaúba'],
    'NAZARE DA MATA': [-7.7417, -35.2278, 'Nazaré da Mata'],
    'SALGUEIRO': [-8.0742, -39.1194, 'Salgueiro'],
    'OURICURI': [-7.8825, -40.0817, 'Ouricuri'],
    'ARARIPINA': [-7.5761, -40.4983, 'Araripina'],
    'PETROLANDIA': [-8.9772, -38.2194, 'Petrolândia'],
    'FLORESTA': [-8.6011, -38.5686, 'Floresta'],
    'CABROBO': [-8.5142, -39.3100, 'Cabrobó'],
    'POMBOS': [-8.1411, -35.3961, 'Pombos'],
    'MORENO': [-8.1186, -35.0972, 'Moreno'],
    'GLORIA DO GOITA': [-8.0017, -35.2928, 'Glória do Goitá'],
    'CHA DE ALEGRIA': [-7.9986, -35.2117, 'Chã de Alegria'],
    'LAGOA DE ITAENGA': [-7.9361, -35.2903, 'Lagoa de Itaenga'],
    'BARREIROS': [-8.8183, -35.1864, 'Barreiros'],
    'TAMANDARE': [-8.7597, -35.1047, 'Tamandaré'],
    'SIRINHAEM': [-8.5906, -35.1158, 'Sirinhaém'],
    'GAMELEIRA': [-8.5844, -35.3867, 'Gameleira'],
    'AGUA PRETA': [-8.7072, -35.5306, 'Água Preta'],
    'MARAIAL': [-8.7903, -35.8267, 'Maraial'],
    'XEXEU': [-8.8022, -35.6264, 'Xexéu'],
    'CORTES': [-8.4706, -35.5411, 'Cortês'],
    'AMARAGI': [-8.3789, -35.4519, 'Amaraji'],
    'AMARAJI': [-8.3789, -35.4519, 'Amaraji'],
    'JOAQUIM NABUCO': [-8.6228, -35.5289, 'Joaquim Nabuco'],
    'RIO FORMOSO': [-8.6636, -35.1586, 'Rio Formoso'],
    'SAO JOSE DA COROA GRANDE': [-8.8978, -35.1478, 'São José da Coroa Grande'],
    'ALIANCA': [-7.6033, -35.2308, 'Aliança'],
    'BUENOS AIRES': [-7.7261, -35.3272, 'Buenos Aires'],
    'TRACUNHAEM': [-7.8017, -35.2389, 'Tracunhaém'],
    'VICENCIA': [-7.6569, -35.3267, 'Vicência'],
    'FERREIROS': [-7.4461, -35.2422, 'Ferreiros'],
    'CAMUTANGA': [-7.4069, -35.2747, 'Camutanga'],
    'ITAMBE': [-7.4106, -35.1119, 'Itambé'],
    'ITAPISSUMA': [-7.7764, -34.8922, 'Itapissuma'],
    'ILHA DE ITAMARACA': [-7.7478, -34.8256, 'Ilha de Itamaracá'],
    'ITAMARACA': [-7.7478, -34.8256, 'Ilha de Itamaracá'],
    'ITAPETIM': [-7.3781, -37.1903, 'Itapetim'],
    'BREJINHO': [-7.3494, -37.2872, 'Brejinho'],
    'TUPARETAMA': [-7.6022, -37.3114, 'Tuparetama'],
    'INGAZEIRA': [-7.6761, -37.4594, 'Ingazeira'],
    'SOLIDAO': [-7.6003, -37.6514, 'Solidão'],
    'QUIXABA': [-7.7192, -37.8481, 'Quixaba'],
    'CALUMBI': [-7.9406, -38.1517, 'Calumbi'],
    'BETANIA': [-8.2742, -38.0342, 'Betânia'],
    'IBIMIRIM': [-8.5406, -37.6903, 'Ibimirim'],
    'INAJA': [-8.9022, -37.8236, 'Inajá'],
    'MANARI': [-8.9636, -37.6544, 'Manari'],
    'TACARATU': [-9.1061, -38.1489, 'Tacaratu'],
    'JATOBA': [-9.1831, -38.2689, 'Jatobá'],
    'MIRANDIBA': [-8.1200, -38.7286, 'Mirandiba'],
    'CARNAUBEIRA DA PENHA': [-8.3183, -38.7450, 'Carnaubeira da Penha'],
    'VERDEJANTE': [-7.9233, -38.9850, 'Verdejante'],
    'SERRITA': [-7.9333, -39.2956, 'Serrita'],
    'PARNAMIRIM': [-8.0906, -39.5783, 'Parnamirim'],
    'TERRA NOVA': [-8.2286, -39.3767, 'Terra Nova'],
    'OROCO': [-8.6203, -39.6022, 'Orocó'],
    'SANTA MARIA DA BOA VISTA': [-8.8075, -39.8256, 'Santa Maria da Boa Vista'],
    'LAGOA GRANDE': [-8.9969, -40.2722, 'Lagoa Grande'],
    'DORMENTES': [-8.4472, -40.7711, 'Dormentes'],
    'AFRANIO': [-8.5150, -41.0050, 'Afrânio'],
    'TRINDADE': [-7.7619, -40.2678, 'Trindade'],
    'IPUBI': [-7.6519, -40.1489, 'Ipubi'],
    'BODOCO': [-7.7783, -39.9411, 'Bodocó'],
    'EXU': [-7.5119, -39.7242, 'Exu'],
    'GRANITO': [-7.7167, -39.6167, 'Granito'],
    'MOREILANDIA': [-7.6306, -39.5514, 'Moreilândia'],
    'CEDRO': [-7.7167, -39.2378, 'Cedro'],
    'SANTA FILOMENA': [-8.1619, -40.6156, 'Santa Filomena'],
    // Cidades fora de PE presentes no cadastro
    'NAVEGANTES': [-26.8986, -48.6544, 'Navegantes (SC)'],
    'RIO GRANDE': [-32.0350, -52.0986, 'Rio Grande (RS)']
  };

  // Bairros reais de CARUARU (coordenadas geográficas exatas de cada bairro!)
  const BAIRROS_CARUARU = {
    'NOSSA SENHORA DAS DORES': [-8.2846, -35.9702],
    'CENTRO': [-8.2842, -35.9708],
    'MAURICIO DE NASSAU': [-8.2738, -35.9665],
    'SALGADO': [-8.2889, -35.9508],
    'KENNEDY': [-8.2994, -35.9825],
    'BOA VISTA': [-8.2932, -35.9936],
    'BOA VISTA 2': [-8.2975, -35.9995],
    'JARDIM BOA VISTA': [-8.2948, -35.9960],
    'BOA VISTA- SOL POENTE': [-8.2962, -35.9980],
    'BOA VISTA - LOTEAMENTO VILA ANDORINHA II': [-8.2912, -36.0040],
    'SANTA ROSA': [-8.2995, -35.9658],
    'DIVINOPOLIS': [-8.2820, -35.9805],
    'ALTO DO MOURA': [-8.2980, -36.0175],
    'VASSOURAL': [-8.2952, -35.9722],
    'PETROPOLIS': [-8.3036, -35.9735],
    'RENDEIRAS': [-8.2920, -35.9360],
    'INDIANOPOLIS': [-8.2788, -35.9558],
    'CAIUCA': [-8.2856, -35.9912],
    'JOSE CARLOS DE OLIVEIRA': [-8.3045, -35.9942],
    'NOVA CARUARU': [-8.2602, -35.9652],
    'CIDADE ALTA': [-8.2768, -35.9778],
    'SAO FRANCISCO': [-8.2792, -35.9735],
    'S FRANCISCO': [-8.2792, -35.9735],
    'UNIVERSITARIO': [-8.2692, -35.9532],
    'DEPUTADO JOSE ANTONIO LIBERATO': [-8.2775, -35.9455],
    'DEP JOSE ANTONIO LIBERATO': [-8.2775, -35.9455],
    'NINA LIBERATO': [-8.2828, -36.0068],
    'SAO JOAO DA ESCOCIA': [-8.2662, -35.9462],
    'ANDORINHA': [-8.2865, -36.0060],
    'VILA ANDORINHA': [-8.2865, -36.0060],
    'ANDORINHA OU XIQUE XIQUE': [-8.2795, -36.0040],
    'LUIZ GONZAGA': [-8.2620, -35.9395],
    'XIQUE-XIQUE': [-8.2725, -36.0030],
    'XIQUE XIQUE': [-8.2725, -36.0030],
    'RES XIQUE XIQUE': [-8.2712, -36.0045],
    'AGAMENOM MAGALHAES': [-8.2650, -35.9805],
    'AGAMENON MAGALHAES': [-8.2650, -35.9805],
    'POSTO AGAMENON MAGALHAES': [-8.2640, -35.9818],
    'RIACHAO': [-8.2895, -35.9860],
    'CIDADE JARDIM': [-8.2655, -35.9570],
    'MARIA AUXILIADORA': [-8.2722, -35.9918],
    'PINHEIROPOLIS': [-8.2760, -35.9975],
    'PENHEIROPOLES': [-8.2760, -35.9975],
    'CEDRO': [-8.2882, -35.9420],
    'JOAO MOTA': [-8.2835, -35.9865],
    'CENTENARIO': [-8.2885, -35.9742],
    'JARDIM PANORAMA': [-8.2682, -35.9745],
    'PANORAMA': [-8.2682, -35.9745],
    'SAO JOSE': [-8.2940, -35.9592],
    'NOSSA SENHORA DAS GRACAS': [-8.2790, -35.9668],
    'VILA NOSSA SRA DAS GRACAS': [-8.2790, -35.9668],
    'MORRO DO BOM JESUS': [-8.2798, -35.9708],
    'DISTRITO INDUSTRIAL': [-8.3165, -35.9775],
    'SEVERINO AFONSO': [-8.2572, -35.9752],
    'NOVO MUNDO': [-8.3082, -35.9648],
    'VILA DO AEROPORTO': [-8.2815, -36.0125],
    'VILA KENNEDY': [-8.2994, -35.9825],
    'RAFAEL': [-8.3420, -36.0580],
    'VILA DO RAFAEL': [-8.3420, -36.0580],
    'VILA CANAA': [-8.1810, -36.0080],
    'VILA PELADAS': [-8.2210, -36.0460],
    'PELADAS': [-8.2210, -36.0460],
    'VILA MURICI': [-8.3340, -35.9320],
    'DISTRITO MURICI': [-8.3340, -35.9320],
    'VILA CAMPOS': [-8.2150, -35.9510],
    'SITIO CAMPOS': [-8.2150, -35.9510],
    'LAGOA DO ALGODAO': [-8.3120, -35.9440],
    'ZONA RURAL': [-8.2480, -36.0120],
    'AREA RURAL DE CARUARU': [-8.2480, -36.0120],
    'JOAO BARRETO': [-8.2910, -35.9670],
    'CAMPO NOVO': [-8.2510, -35.9550],
    'RUA DA CONCEICAO': [-8.2845, -35.9695],
    'LOTTO PARQUE REAL': [-8.2610, -35.9480]
  };

  // Bairros conhecidos em outras cidades-polo
  const BAIRROS_EXTRA = {
    'GARANHUNS': {
      'SANTO ANTONIO': [-8.8902, -36.4940],
      'HELIOPOLIS': [-8.8825, -36.4840],
      'BOA VISTA': [-8.8955, -36.4890],
      'ALOISIO PINTO': [-8.8980, -36.5030],
      'SAO JOSE': [-8.8860, -36.4985],
      'MAGANO': [-8.8915, -36.5075],
      'COHAB 1': [-8.8840, -36.4730],
      'COHAB 2': [-8.9020, -36.4790],
      'COHAB 3': [-8.9050, -36.4930],
      'INDIANOPOLIS': [-8.8805, -36.4795],
      'SEVERIANO MORAES FILHO': [-8.8865, -36.4770],
      'DOM HELDER CAMARA': [-8.9040, -36.4850],
      'FRANCISCO SIMAO DOS SANTOS FIGUEIRA': [-8.9015, -36.4795],
      'BRASILIA': [-8.8940, -36.5020]
    },
    'SANTA CRUZ DO CAPIBARIBE': {
      'CENTRO': [-7.9577, -36.2053],
      'SAO CRISTOVAO': [-7.9510, -36.2010],
      'NOVA SANTA CRUZ': [-7.9535, -36.2125],
      'CRUZ ALTA': [-7.9630, -36.2015],
      'SANTO AGOSTINHO': [-7.9625, -36.2110],
      'BELA VISTA': [-7.9550, -36.1970],
      'ARCO VERDE': [-7.9495, -36.2085],
      'RIO VERDE': [-7.9665, -36.2065],
      'MALHADA DO MEIO': [-7.9470, -36.1985],
      'SAO MIGUEL': [-7.9605, -36.2155],
      'MORADA NOVA': [-7.9455, -36.2140],
      'DONA LICA': [-7.9655, -36.1955]
    },
    'GRAVATA': {
      'CENTRO': [-8.2016, -35.5653],
      'PRADO': [-8.1980, -35.5580],
      'CRUZEIRO': [-8.2060, -35.5615],
      'NOVO GRAVATA': [-8.1955, -35.5735],
      'SAO JOSE': [-8.2045, -35.5715],
      'NOSSA SENHORA DAS GRACAS': [-8.1995, -35.5705],
      'MARIA AUXILIADORA': [-8.2080, -35.5570],
      'BOA VISTA': [-8.1945, -35.5635],
      'PORTA FLORESTA': [-8.2100, -35.5740]
    },
    'BEZERROS': {
      'CENTRO': [-8.2348, -35.7879],
      'SAO SEBASTIAO': [-8.2305, -35.7825],
      'SANTO AMARO': [-8.2385, -35.7840],
      'SANTO AMARO I': [-8.2385, -35.7840],
      'SANTO AMARO II': [-8.2410, -35.7805],
      'SAO PEDRO': [-8.2320, -35.7945],
      'NOSSA SENHORA APARECIDA': [-8.2295, -35.7895],
      'SALGADO': [-8.2395, -35.7935],
      'ENCRUZILHADA DE SAO JOAO': [-8.2540, -35.8290]
    },
    'SURUBIM': {
      'CENTRO': [-7.8325, -35.7547],
      'SAO JOSE': [-7.8285, -35.7500],
      'COHAB': [-7.8370, -35.7495],
      'SAO SEBASTIAO': [-7.8355, -35.7600],
      'CABACEIRA': [-7.8290, -35.7605],
      'BELA VISTA': [-7.8390, -35.7555]
    },
    'TORITAMA': {
      'CENTRO': [-8.0067, -36.0566],
      'PARQUE DAS FEIRAS': [-8.0020, -36.0520],
      'COHAB': [-8.0105, -36.0525],
      'FAZENDA VELHA': [-8.0095, -36.0620],
      'PLANALTO': [-8.0035, -36.0615],
      'DEUS E FIEL': [-8.0130, -36.0585]
    }
  };

  // Hash determinístico FNV-1a para espalhar pontos no mesmo bairro/cidade sem nunca mudar de lugar
  function hashStr(s) {
    let h = 2166136261;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function formatarLocal(str) {
    if (!str) return '';
    const key = norm(str);
    if (CIDADES[key]) return CIDADES[key][2];
    const lower = String(str).trim().toLowerCase();
    const prep = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'em']);
    return lower.split(/\s+/).map((w, i) => {
      if (i > 0 && prep.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function resolverCidade(cidadeRaw) {
    const key = norm(cidadeRaw);
    if (!key) return null;
    if (CIDADES[key]) return { key, lat: CIDADES[key][0], lng: CIDADES[key][1], nome: CIDADES[key][2], exato: true };
    // Tentar busca parcial se tiver sufixo/prefixo
    for (const [k, v] of Object.entries(CIDADES)) {
      if (key === k || (key.length >= 5 && (k.includes(key) || key.includes(k)))) {
        return { key: k, lat: v[0], lng: v[1], nome: v[2], exato: true };
      }
    }
    return null;
  }

  function resolverCoordenadaCliente(cod, cidadeRaw, bairroRaw) {
    const cidKey = norm(cidadeRaw);
    const baiKey = norm(bairroRaw);
    const cidInfo = resolverCidade(cidadeRaw);

    let baseLat = FILIAL_CARUARU.lat;
    let baseLng = FILIAL_CARUARU.lng;
    let precisao = 'fallback';
    let cidadeNome = cidadeRaw ? formatarLocal(cidadeRaw) : 'Não informada';

    if (cidInfo) {
      baseLat = cidInfo.lat;
      baseLng = cidInfo.lng;
      cidadeNome = cidInfo.nome;
      precisao = 'cidade';

      if (cidInfo.key === 'CARUARU' && baiKey) {
        if (BAIRROS_CARUARU[baiKey]) {
          baseLat = BAIRROS_CARUARU[baiKey][0];
          baseLng = BAIRROS_CARUARU[baiKey][1];
          precisao = 'bairro';
        } else {
          for (const [bk, coords] of Object.entries(BAIRROS_CARUARU)) {
            if (baiKey.includes(bk) || (bk.length >= 6 && bk.includes(baiKey))) {
              baseLat = coords[0];
              baseLng = coords[1];
              precisao = 'bairro';
              break;
            }
          }
        }
      } else if (BAIRROS_EXTRA[cidInfo.key] && baiKey) {
        const bMap = BAIRROS_EXTRA[cidInfo.key];
        if (bMap[baiKey]) {
          baseLat = bMap[baiKey][0];
          baseLng = bMap[baiKey][1];
          precisao = 'bairro';
        } else {
          for (const [bk, coords] of Object.entries(bMap)) {
            if (baiKey.includes(bk) || (bk.length >= 6 && bk.includes(baiKey))) {
              baseLat = coords[0];
              baseLng = coords[1];
              precisao = 'bairro';
              break;
            }
          }
        }
      }
    }

    // Dispersão determinística em espiral áurea dentro do bairro/cidade
    // Se temos bairro exato: raio bem justo (~350m max)
    // Se temos cidade + bairro sem coord própria: desloca primeiro o centro do bairro (~1.2km) e depois o cliente (~280m)
    const hCli = hashStr(String(cod) + '|' + cidKey + '|' + baiKey);
    const angCli = ((hCli % 3600) / 3600) * Math.PI * 2;
    const radUnit = Math.sqrt(((hCli >>> 10) % 1000) / 1000);

    let dLat = 0, dLng = 0;
    if (precisao === 'bairro') {
      const r = 0.00055 + radUnit * 0.0032; // ~60m a ~380m
      dLat = Math.sin(angCli) * r;
      dLng = Math.cos(angCli) * r * 1.04;
    } else if (precisao === 'cidade') {
      if (baiKey && baiKey !== 'CENTRO' && baiKey !== 'CENTRO IMP' && baiKey !== 'A') {
        const hBai = hashStr(cidKey + '|' + baiKey);
        const angBai = ((hBai % 3600) / 3600) * Math.PI * 2;
        const rBai = 0.0022 + (((hBai >>> 8) % 1000) / 1000) * 0.0085;
        dLat += Math.sin(angBai) * rBai;
        dLng += Math.cos(angBai) * rBai * 1.04;
      }
      const r = 0.00045 + radUnit * 0.0032;
      dLat += Math.sin(angCli) * r;
      dLng += Math.cos(angCli) * r * 1.04;
    } else {
      const r = 0.01 + radUnit * 0.03;
      dLat = Math.sin(angCli) * r;
      dLng = Math.cos(angCli) * r;
    }

    return {
      lat: +(baseLat + dLat).toFixed(6),
      lng: +(baseLng + dLng).toFixed(6),
      cidadeKey: cidInfo ? cidInfo.key : (cidKey || 'SEM_CIDADE'),
      cidadeNome,
      bairroNome: bairroRaw ? formatarLocal(bairroRaw) : 'Não informado',
      precisao
    };
  }

  return {
    FILIAL_CARUARU,
    CIDADES,
    BAIRROS_CARUARU,
    norm,
    formatarLocal,
    resolverCidade,
    resolverCoordenadaCliente
  };
})();
