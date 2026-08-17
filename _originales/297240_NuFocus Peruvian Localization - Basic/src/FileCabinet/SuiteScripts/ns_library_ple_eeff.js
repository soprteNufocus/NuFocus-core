/**
 * File: ns_library_journal_all.js
 * ID: customscript_ns_library_journal
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope Public
 */



define(['N/runtime', 'N/log', 'N/search', 'N/record', 'N/query', 'N/format'],
    function (runtime, log, search, record, query, format) {
        const MAX_FILE_SIZE = 9400000;
        const MAX_REMAINING_USAGE = 300;
        const MAX_PAGINATION_SIZE = 1000;
        const libroContable = "4";
        const saldoColDebe = 8;
        const saldoColHaber = 9;
        const movColDebe = 4;
        const movColHaber = 5;
        const departCol = 15;
        const claseCol = 14; 
        var ArrData = new Array();
        var departExtra = 0;
        

        function beforeLoad(context) {
            log.debug({
                title: 'Entry',
                details: 'Process EEFF'
            });
        }

        //Realiza el proceso de generación de un libro específico y obtiene el monto del rubro requerido
        function obtenerMontoRubroLibro(idSubsidiaria, periodo, codigoeeff, libro, rubro)
        {


        }

        //Genera el reporte y devuelve una matriz con los resultados
        function generarLibro(environmentFeatures, scriptParameters, auxiliaryRecords, libro)
        {
            
            // var ArrData = new Array();
            

            // try {
                //let environmentFeatures = getEnviromentFeatures();
                //let scriptParameters = getScriptParameters();
                //log.error("scriptParameters", scriptParameters);
                var accounts = ["10"];
          
                /*var auxiliaryRecords = getAuxiliaryRecords(
                  environmentFeatures,
                  scriptParameters
                );*/

                //log.debug("ID Catalogo", idCatalog);
                var cuentasRubro = generateSearch(
                  scriptParameters,
                  auxiliaryRecords,
                  environmentFeatures
                );
                log.debug("ANTES DE SEPARAR LAS CUENTAS RUBRO", cuentasRubro);
                cuentasRubro = separarCuentas(cuentasRubro);
          
                var rubros = generateSearch34(
                  scriptParameters,
                  auxiliaryRecords
                );
                log.debug("RUBROS", rubros);
                //log.debug("CUENTAS RUBRO", cuentasRubro);
          
                var accountIds = findAccountsByMultipleAccounts(
                  accounts,
                  scriptParameters.subsidiaryId,
                  scriptParameters.context
                );
                log.error("getAuxiliaryRecords", auxiliaryRecords);
                log.debug("accountIds", accountIds);
                // log.debug("getAuxiliaryRecords", auxiliaryRecords);
                // if (!scriptParameters.logRecordId)
                //   scriptParameters.logRecordId = createLogRecord(
                //     scriptParameters,
                //     environmentFeatures.hasSubsidiaries,
                //     auxiliaryRecords
                //   );
          
                //var acumulador={"2D01ST":{"total":-87663070.82000001},"2D0201":{"total":30335956.709999993},"2D02ST":{"total":-57327114.11000001},"2D0302":{"total":130808.25},"2D0301":{"total":231},"2D0403":{"total":-1785702.16},"2D03ST":{"total":-1654662.91},"2D0401":{"total":-58465.14},"2D0402":{"total":10185841.09},"2D0410":{"total":-43673.580000000075},"2D04ST":{"total":10083702.370000001},"2D0502":{"total":3844461.08},"2D07ST":{"total":3844461.08}};
          
                
          
           
          
                //PARA CUENTAS SIN CLASE NI DPTO
                obtieneResultadosIniciales(scriptParameters, auxiliaryRecords, 1);
                log.debug("obtieneResultadosIniciales 1", ArrData);
                obtieneResultadosMovimientos(scriptParameters, auxiliaryRecords, 1);
                log.debug("obtieneResultadosMovimientos 1", ArrData);
                obtieneResultadosGeneralBalance(scriptParameters, auxiliaryRecords, 1);
                log.debug("obtieneResultadosGeneralBalance 1", ArrData);
                var ArrData1 = ArrData;
                ArrData = [];
          
                //PARA CUENTAS CON CLASE O DPTO
                obtieneSoloMovimientos(scriptParameters);
                log.debug("obtieneSoloMovimientos", ArrData);
                var ArrData2 = ArrData;
                /*for (let i = 0; i < ArrData.length; i++) {
                  if (ArrData[i][0] == "6599101" || ArrData[i][0] == "6841501") {
                    log.debug(ArrData[i][0] , ArrData[i]); // 28
                  }
                }*/
                        
                log.debug("CUENTAS RUBRO", cuentasRubro);

                log.error('rubros', rubros)
                log.error('cuentasRubro', cuentasRubro)
                log.error('ArrData1', ArrData1)
                log.error('ArrData2', ArrData2)
          
                var saldoRubros = vincularSaldos(
                  rubros,
                  cuentasRubro,
                  ArrData1,
                  ArrData2
                );
          
                log.error('saldoRubrosple', saldoRubros)

                return saldoRubros;

            // } catch (error) {
            //     log.error("errorple", error);
            //   }


        }

        function obtieneSoloMovimientos(scriptParameters){
          var searchId;
      
          //MOVIMIENTOS CON CLASE Y/O DPTO
          searchId = "customsearch_ns_pe_eeff_tri_bal_cd"; //  customsearch_ns_pe_trial_balance_classdp
      
          var searchLoad = search.load({
            id: searchId,
          });
          var filters = searchLoad.filters;
          var filterOne = search.createFilter({
            name: "postingperiod",
            operator: search.Operator.ONORBEFORE,
            values: scriptParameters.periodId,
          });
      
          var filterTwo = search.createFilter({
            name: "subsidiary",
            operator: search.Operator.ANYOF,
            values: scriptParameters.subsidiaryId,
          });
          filters.push(filterOne);
          filters.push(filterTwo);
      
          var initMinDoc = 0;
          var initMaxDoc = 1000;
          var resultSet = searchLoad.run(); //.each(function(result) {
          var busqStop = false;
          var superaMemoria = false;
          var filAuxiliar = 0;
      
          while (!busqStop) {
            var result = resultSet.getRange({
              start: initMinDoc,
              end: initMaxDoc,
            });
            if (result != null && result != "") {
              var intLength = result.length;
              for (let i = 0; i < intLength; i++) {
                // Cantidad de lienas
                filAuxiliar++;
      
                // Obtiene los valores de la columna
                // columnsDatosInic = objDatosInicialesSearchResult[filDatosInic].getAllColumns();
      
                // Descripcion del Articulo
      
                var ArrTemp = new Array();
                ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
                ArrTemp[1] = result[i].getValue(searchLoad.columns[1]);
                ArrTemp[2] = 0;
                ArrTemp[3] = 0;
      
                /*if (result[i].getValue(searchLoad.columns[2]) == '.00') { 
                                  ArrTemp[2] = 0; 
                              } else {
                                  ArrTemp[2] = result[i].getValue(searchLoad.columns[2]);
                              }*/
      
                /*if (result[i].getValue(searchLoad.columns[3]) == '.00') { 
                                  ArrTemp[3] = 0; 
                              } else {
                                  ArrTemp[3] = result[i].getValue(searchLoad.columns[3]);
                              }*/
      
                ArrTemp[4] = result[i].getValue(searchLoad.columns[1]);
                ArrTemp[5] = result[i].getValue(searchLoad.columns[2]);
                ArrTemp[6] = result[i].getValue(searchLoad.columns[2]);
                ArrTemp[7] = result[i].getValue(searchLoad.columns[3]);
      
                var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
                if (tempMon >= 0) {
                  ArrTemp[8] = tempMon.toFixed(2);
                  ArrTemp[9] = 0;
                } else {
                  ArrTemp[8] = 0;
                  ArrTemp[9] = (
                    -1 * parseFloat(ArrTemp[6]) +
                    parseFloat(ArrTemp[7])
                  ).toFixed(2);
                }
      
                if (result[i].getValue(searchLoad.columns[4]) >= 0) {
                  ArrTemp[2] = result[i].getValue(searchLoad.columns[4]);
                  ArrTemp[3] = 0;
                } else {
                  ArrTemp[2] = 0;
                  ArrTemp[3] = Math.abs(result[i].getValue(searchLoad.columns[4]));
                }
      
                ArrTemp[14] = result[i].getValue(searchLoad.columns[6]); //ClASE
                ArrTemp[15] = result[i].getValue(searchLoad.columns[7]); // DEPARTAMENTO
      
                
                ArrData.push(ArrTemp);
              }
              // Quiebre de 1000 en 1000
              initMinDoc = initMaxDoc;
              initMaxDoc += 1000;
              if (intLength < 1000) {
                busqStop = true;
              }
            } else {
              busqStop = true;
            }
          }
      
          return true;
        }


        function findAccountsByMultipleAccounts(Accounts, subsidiary, context) {
          var accountIds = [];
      
          var accountSearch;
          var accountsStr = "";
          for (var i = 0; i < Accounts.length; i++) {
            if (i < Accounts.length - 1) {
              accountsStr = accountsStr + "'" + Accounts[i] + "', ";
            } else {
              accountsStr = accountsStr + "'" + Accounts[i] + "'";
            }
          }
          // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los dos primeros dígitos.
          var formulaTextAccounts =
            "CASE WHEN SUBSTRING({number},1,2) IN (" +
            accountsStr +
            ") THEN 1 ELSE 0 END";
      
          for (var i = 0; i < Accounts.length; i++) {
            //FILTROS (ORDEN)
            //1. SUBSIDIARIA (SI EXISTE)
            //2. custrecord_ns_localbook
            //3.1 SI TIENE CONTEXTO, CONTEXTO Y NUMERO LOCALIZADO
            //3.2 NO TIENE CONTEXTO, EL NUMERO DE LA CUENTA
      
            if (subsidiary != null) {
              var accountSearch = search.create({
                type: search.Type.ACCOUNT,
                filters: [
                  search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: subsidiary,
                  }),
                  search.createFilter({
                    name: "custrecord_ns_localbook",
                    operator: search.Operator.IS,
                    values: true,
                  }),
                ],
                columns: ["internalid"],
              });
            } else {
              var accountSearch = search.create({
                type: search.Type.ACCOUNT,
                filters: [
                  search.createFilter({
                    name: "custrecord_ns_localbook",
                    operator: search.Operator.IS,
                    values: true,
                  }),
                ],
                columns: ["internalid"],
              });
            }
      
            //EVALUAR SI INSTANCIA MANEJA CONTEXTO
            if (context != null) {
              //AGREGAR EL FILTRO DE CONTEXTO
      
              var contextFilter = search.createFilter({
                name: "accountingcontext",
                //join: 'accountingtransaction',
                operator: search.Operator.IS,
                values: [context],
              });
              accountSearch.filters.push(contextFilter);
      
              //AGREGA FILTRO DE NUMERO DE CUENTA LOCALIZADO
              var contextFilter2 = search.createFilter({
                name: "localizednumber",
                operator: search.Operator.STARTSWITH,
                values: Accounts[i],
              });
              accountSearch.filters.push(contextFilter2);
            } else {
              var contextFilter2 = search.createFilter({
                name: "number",
                operator: search.Operator.STARTSWITH,
                values: Accounts[i],
              });
              accountSearch.filters.push(contextFilter2);
            }
      
            accountSearch.run().each(function (result) {
              var accountId = result.getValue("internalid");
              accountIds.push(accountId);
              return true; // Continúa procesando los resultados.
            });
          }
      
          return accountIds;
        }

        const generateSearch = (
          scriptParameters,
          auxiliaryRecords,
          environmentFeatures
        ) => {
          var savedSearchRubro = search.create({
            type: "customrecord_ns_ple_est_finan_rubro_cuen",
            columns: [
              search.createColumn({
                name: "custrecord_ns_ple_eeff_cta",
                label: "Cuenta"
              }),
              search.createColumn({
                name: "custrecord_ns_ple_eeff_operacion",
                label: "Operacion",
              }),
              search.createColumn({
                name: "custrecord_ns_ple_anex34_est_fin_codigo", // Aqui tenemos el codigo del rubro
                join: "custrecord_nd_ple_eeff_rubro",
              }),
              search.createColumn({
                name: "custrecord_ns_ple_anex34_est_fin_orden",
                join: "custrecord_nd_ple_eeff_rubro",
                sort: search.Sort.ASC,
              }), //Ayuda a comparar los codigos
              search.createColumn({
                name: "custrecord_ns_ple_eeff_naturaleza",
                label: "Naturaleza",
              }),
              search.createColumn({
                name: "custrecord_ns_ple_eeff_debehaber",
                label: "Debehaber",
              }),
              search.createColumn({
                name: "custrecord_ns_ple_eeff_dpto",
                label: "Departamento",
              }),
              search.createColumn({
                name: "custrecord_ns_ple_eeff_clase",
                label: "Clase",
              }),
            ],
          });
      
          //log.error('savedSearch1',savedSearch1);
      
          log.error("subsidiaryIdg", scriptParameters.subsidiaryId);
      
          //AGREGAR FILTRO DE SUBSIDIARIA
          if (environmentFeatures.hasSubsidiaries) {
            let subsidiaryFilter = search.createFilter({
              name: "custrecord_ns_ple_eeff_subidiaria",
              operator: search.Operator.ANYOF,
              values: scriptParameters.subsidiaryId,
            });
            savedSearchRubro.filters.push(subsidiaryFilter);
          }
          if (environmentFeatures.hasSubsidiaries) {
            let catalogFilter = search.createFilter({
              name: "custrecord_ns_ple_eeff_catalog",
              operator: search.Operator.ANYOF,
              values: auxiliaryRecords.subsidiary.idCatalog[0].value,
            });
            savedSearchRubro.filters.push(catalogFilter);
          }
          if (environmentFeatures.hasSubsidiaries) {
            let bookFilter = search.createFilter({
              name: "custrecord_nd_ple_reporte",
              operator: search.Operator.ANYOF,
              values: libroContable,
            });
            savedSearchRubro.filters.push(bookFilter);
          }
      
          //FIN DE CREACION DE SEARCH PARA CARGA DE INFORMACIÓN DE ACCIONISTAS
          //OBTENER Y ACUMULAR MONTOS DE ACCIONES (NUMERO DE ACCIONES / PORCENTAJE)
          let json1 = {};
          var auxArray = new Array();
      
          // Fetch the data from the saved search
          let pagedData1 = savedSearchRubro.runPaged({
            pageSize: MAX_PAGINATION_SIZE,
          });
          log.error("savedSearchRubro - pagedData1", pagedData1);
          // Process the data
          for (let i = 0; i < pagedData1.pageRanges.length; i++) {
            let page = pagedData1.fetch({
              index: pagedData1.pageRanges[i].index,
            });
            for (let j = 0; j < page.data.length; j++) {
              let result = page.data[j];
              //log.debug('armar json',result);
              json1[j] = {};
              json1[j].cuenta = result.getValue(result.columns[0]);
              json1[j].operacion = result.getValue(result.columns[1]);
              json1[j].codigo = result.getValue(result.columns[2]);
              json1[j].naturaleza = result.getValue(result.columns[4]);
              json1[j].debehaber = result.getValue(result.columns[5]);
              json1[j].departamento = result.getValue(result.columns[6]);
              json1[j].clase = result.getValue(result.columns[7]);
              auxArray.push(json1[j]);
            }
          }
          log.debug("AQUII", auxArray);
          return auxArray;
        };
      
        const generateSearch34 = (
          scriptParameters,
          auxiliaryRecords
        ) => {
          var savedSearchRubro = search.create({
            type: "customrecord_ns_ple_anex34_cod_est_finan",
            columns: [
              search.createColumn({
                name: "custrecord_ns_ple_anex34_est_fin_codigo",
                label: "Codigo",
              }),
              search.createColumn({
                name: "custrecord_ns_ple_anex34_est_fin_orden",
                label: "Orden",
                sort: search.Sort.ASC,
              }),
              search.createColumn({
                name: "custrecord_ns_ple_anex34_est_fin_tipo",
                label: "Tipo",
              }),
            ],
          });
      
          //log.error('savedSearch1',savedSearch1);
      
          log.error("subsidiaryIdg", scriptParameters.subsidiaryId);
      
          //AGREGAR FILTRO DE SUBSIDIARIA
          /*if(environmentFeatures.hasSubsidiaries){
                      let subsidiaryFilter = search.createFilter({
                          name: "custrecord_ns_ple_eeff_subidiaria",
                          operator: search.Operator.ANYOF,
                          values: scriptParameters.subsidiaryId
                      });
                      savedSearchRubro.filters.push(subsidiaryFilter);
                   }
                   */
          let catalogFilter = search.createFilter({
            name: "custrecord_ns_ple_anex34_est_fin_anex_22",
            operator: search.Operator.ANYOF,
            values: auxiliaryRecords.subsidiary.idCatalog[0].value,
          });
          savedSearchRubro.filters.push(catalogFilter);
      
          let bookFilter = search.createFilter({
            name: "custrecord_ns_ple_anex34_est_fin_libro",
            operator: search.Operator.ANYOF,
            values: libroContable,
          });
          savedSearchRubro.filters.push(bookFilter);
          log.debug("BOOK", bookFilter);
      
          //FIN DE CREACION DE SEARCH PARA CARGA DE INFORMACIÓN DE ACCIONISTAS
          //OBTENER Y ACUMULAR MONTOS DE ACCIONES (NUMERO DE ACCIONES / PORCENTAJE)
          let json1 = {};
          var auxArray = new Array();
      
          // Fetch the data from the saved search
          let pagedData1 = savedSearchRubro.runPaged({
            pageSize: MAX_PAGINATION_SIZE,
          });
          log.error("savedSearchRubro - pagedData1", pagedData1);
          // Process the data
          for (let i = 0; i < pagedData1.pageRanges.length; i++) {
            let page = pagedData1.fetch({
              index: pagedData1.pageRanges[i].index,
            });
            for (let j = 0; j < page.data.length; j++) {
              let result = page.data[j];
              json1[j] = {};
              json1[j].codigo = result.getValue(result.columns[0]);
              json1[j].orden = result.getValue(result.columns[1]);
              json1[j].tipo = result.getValue(result.columns[2]);
              auxArray.push(json1[j]);
            }
          }
          log.debug("AQUII", auxArray);
          return auxArray;
        };

        function obtieneResultadosIniciales(
          scriptParameters,
          auxiliaryRecords,
          tipo
        ) {
          //log.error();
          var searchId = "";
          switch (tipo) {
            case 1: { //SALDOS INICIALES
              searchId = "customsearch_ns_pe_eeff_trial_balance_si"; //customsearch_ns_pe_trial_balance_si
              break;
            }
            case 2: { //SALDOS INCIALES CON CLASE Y DPTO
              searchId = "customsearch_ns_pe_eeff_tri_bal_si_cd"; //customsearch_ns_pe_trial_balance_si_clsd
              break;
            }
          }
      
          var searchLoad = search.load({
            id: searchId,
          });
          var filters = searchLoad.filters;
          var filterOne = search.createFilter({
            name: "enddate",
            join: "accountingperiod",
            operator: search.Operator.BEFORE,
            values: auxiliaryRecords.period.startDate,  // 1/1/2023
          });
          var filterTwo = search.createFilter({
            name: "subsidiary",
            operator: search.Operator.ANYOF,
            values: scriptParameters.subsidiaryId, 
          });
          filters.push(filterOne);
          filters.push(filterTwo);
          var initMinDoc = 0;
          var initMaxDoc = 1000;
          var resultSet = searchLoad.run();
          var busqStop = false;
          var superaMemoria = false;
          var filAuxiliar = 0;
          while (!busqStop) {
            var result = resultSet.getRange({
              start: initMinDoc,
              end: initMaxDoc,
            });
      
            if (result != null && result != "") {
              log.error("rango", initMinDoc + "-" + initMaxDoc);
              var intLength = result.length;
              log.error("tamano", intLength);
              //log.error("Remaining governance units Ini: " + scriptObj.getRemainingUsage());
              for (var i = 0; i < intLength; i++) {
                // Cantidad de lienas
                filAuxiliar++;
      
                // Obtiene los valores de la columna
                // columnsDatosInic = objDatosInicialesSearchResult[filDatosInic].getAllColumns();
      
                // Descripcion del Articulo
      
                var ArrTemp = new Array();
                ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
                ArrTemp[1] = result[i].getValue(searchLoad.columns[1]);
                ArrTemp[2] = 0;
                ArrTemp[3] = 0;
      
                /*if (result[i].getValue(searchLoad.columns[2]) == '.00') { 
                                  ArrTemp[2] = 0; 
                              } else {
                                  ArrTemp[2] = result[i].getValue(searchLoad.columns[2]);
                              }*/
      
                /*if (result[i].getValue(searchLoad.columns[3]) == '.00') { 
                                  ArrTemp[3] = 0; 
                              } else {
                                  ArrTemp[3] = result[i].getValue(searchLoad.columns[3]);
                              }*/
      
                ArrTemp[4] = 0;
                ArrTemp[5] = 0;
                ArrTemp[6] = result[i].getValue(searchLoad.columns[2]);
                ArrTemp[7] = result[i].getValue(searchLoad.columns[3]);
      
                var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
                if (tempMon >= 0) {
                  ArrTemp[8] = tempMon.toFixed(2);
                  ArrTemp[9] = 0;
                } else {
                  ArrTemp[8] = 0;
                  ArrTemp[9] = (
                    -1 * parseFloat(ArrTemp[6]) +
                    parseFloat(ArrTemp[7])
                  ).toFixed(2);
                }
      
                if (result[i].getValue(searchLoad.columns[4]) >= 0) {
                  ArrTemp[2] = result[i].getValue(searchLoad.columns[4]);
                  ArrTemp[3] = 0;
                } else {
                  ArrTemp[2] = 0;
                  ArrTemp[3] = Math.abs(result[i].getValue(searchLoad.columns[4]));
                }
                if (tipo == 2) {
                  ArrTemp[14] = result[i].getValue(searchLoad.columns[6]); //ClASE
                  ArrTemp[15] = result[i].getValue(searchLoad.columns[7]); // DEPARTAMENTO
                }
                ArrData[i] = ArrTemp;
              }
              // Quiebre de 1000 en 1000
              initMinDoc = initMaxDoc;
              initMaxDoc += 1000;
              if (intLength < 1000) {
                log.error("final");
                busqStop = true;
              }
            } else {
              busqStop = true;
            }
          }
      
          return true;
        }

        /*****************************************************
           * Carga la busqueda de Saldos MOvimientos
           * Name : NuSuite PE - Trial Balance - Movements
           * ID   : customsearch_ns_pe_trial_balance
           *************************************************** */
        function obtieneResultadosMovimientos(
          scriptParameters,
          auxiliaryRecords,
          tipo
        ) {
          log.error("Empieza", "obtieneResultadosMovimientos");
          var searchId;
      
          switch (tipo) {
            case 1: {
              //MOVIMIENTOS
              searchId = "customsearch_ns_pe_eeff_trial_balance"; //customsearch_ns_pe_trial_balance
              break;
            }
            case 2: {
              //MOVIMIENTOS CON CLASE Y/O DPTO
              searchId = "customsearch_ns_pe_eeff_tri_bal_cd"; //customsearch_ns_pe_eeff_tri_bal_cd - customsearch_ns_pe_trial_balance_classdp
              break;
            }
          }
      
          var searchLoad = search.load({
            id: searchId,
          });
          var filters = searchLoad.filters;
          var filterOne = search.createFilter({
            name: "postingperiod",
            operator: search.Operator.ONORBEFORE,
            values: scriptParameters.periodId,
          });
      
          var filterTwo = search.createFilter({
            name: "subsidiary",
            operator: search.Operator.ANYOF,
            values: scriptParameters.subsidiaryId,
          });
          filters.push(filterOne);
          filters.push(filterTwo);
          var initMinDoc = 0;
          var initMaxDoc = 1000;
          var resultSet = searchLoad.run(); //.each(function(result) {
          var busqStop = false;
          var superaMemoria = false;
          var filAuxiliar = 0;
      
          while (!busqStop) {
            var result = resultSet.getRange({
              start: initMinDoc,
              end: initMaxDoc,
            });
            if (result != null && result != "") {
              var intLength = result.length;
              for (var i = 0; i < intLength; i++) {
                // Cantidad de lienas
                filAuxiliar++;
                //var itemName1 = result[i].getValue(searchLoad.columns[0]);
                //log.error('tipoCuenta',result[i].getValue(searchLoad.columns[4]));
      
                for (var j = 0; j < ArrData.length; j++) {
                  var existe = false;
                  //log.error('Data Comparar',ArrData[j][0]+' - '+result[i].getValue(searchLoad.columns[0]));
                  if (ArrData[j][0] == result[i].getValue(searchLoad.columns[0])) {
                    /*
                                        if(result[i].getValue(searchLoad.columns[3])>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
                                          log.error('Tipo 1');
                                            ArrData[j][4]=result[i].getValue(searchLoad.columns[3]);
                                            ArrData[j][5]='0.00';
                                        }
                                        if(result[i].getValue(searchLoad.columns[3])<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
                                          log.error('Tipo 2');
                                            ArrData[j][4]='0.00';
                                            ArrData[j][5]=result[i].getValue(searchLoad.columns[3])*-1;
        
                                        }
                                        if(result[i].getValue(searchLoad.columns[3])<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
                                          log.error('Tipo 3');
                                            ArrData[j][4]=result[i].getValue(searchLoad.columns[3]);
                                            ArrData[j][5]='0.00';
                                        }
                                        if(result[i].getValue(searchLoad.columns[3])>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
                                          log.error('Tipo 4');
                                            ArrData[j][4]='0.00';
                                            ArrData[j][5]=result[i].getValue(searchLoad.columns[3])*-1;
        
                                        }
                                        */
                    ArrData[j][4] = result[i].getValue(searchLoad.columns[1]);
                    ArrData[j][5] = result[i].getValue(searchLoad.columns[2]);
      
                    //ArrData[j][5]=result[i].getValue(searchLoad.columns[2]);
                    ArrData[j][6] =
                      parseFloat(ArrData[j][2]) + parseFloat(ArrData[j][4]);
                    ArrData[j][7] =
                      parseFloat(ArrData[j][3]) + parseFloat(ArrData[j][5]);
      
                    var tempMon =
                      parseFloat(ArrData[j][6]) - parseFloat(ArrData[j][7]);
                    if (tempMon >= 0) {
                      ArrData[j][8] = tempMon.toFixed(2);
                      ArrData[j][9] = 0;
                    } else {
                      ArrData[j][8] = 0;
                      ArrData[j][9] = (
                        -1 * parseFloat(ArrData[j][6]) +
                        parseFloat(ArrData[j][7])
                      ).toFixed(2);
                    }
                    if (ArrData[j][4] == 0) {
                      ArrData[j][4] = 0;
                    }
                    if (ArrData[j][5] == 0) {
                      ArrData[j][5] = 0;
                    }
                    if (ArrData[j][6] == 0) {
                      ArrData[j][6] = 0;
                    }
                    if (ArrData[j][7] == 0) {
                      ArrData[j][7] = 0;
                    }
                    if (tipo == 2) {
                      ArrData[j][14] = result[i].getValue(searchLoad.columns[6]);
                      ArrData[j][15] = result[i].getValue(searchLoad.columns[7]);
                    }
      
                    existe = true;
                    break;
                  }
                }
                if (!existe) {
                  var ca = ArrData.length;
                  var ArrTemp = new Array();
                  ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
                  ArrTemp[1] = result[i].getValue(searchLoad.columns[5]);
                  ArrTemp[2] = 0;
                  ArrTemp[3] = 0;
                  ArrTemp[4] = result[i].getValue(searchLoad.columns[1]);
                  ArrTemp[5] = result[i].getValue(searchLoad.columns[2]);
                  ArrTemp[6] = ArrTemp[4];
                  ArrTemp[7] = ArrTemp[5];
                  var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
                  if (tempMon >= 0) {
                    ArrTemp[8] = tempMon.toFixed(2);
                    ArrTemp[9] = 0;
                  } else {
                    ArrTemp[8] = 0;
                    ArrTemp[9] = (
                      -1 * parseFloat(ArrTemp[6]) +
                      parseFloat(ArrTemp[7])
                    ).toFixed(2);
                  }
                  ArrData[ca] = ArrTemp;
                }
              }
              // Quiebre de 1000 en 1000
              initMinDoc = initMaxDoc;
              initMaxDoc += 1000;
              if (intLength < 1000) {
                busqStop = true;
              }
            } else {
              busqStop = true;
            }
          }
      
          return true;
        }
        
          
         
          /*****************************************************
           * Carga la busqueda de Saldos MOvimientos
           * Name : NuSuite PE - Trial Balance - General Balance y PL
           * ID   : customsearch_ns_pe_trial_balance_si_2
           *************************************************** */
          function obtieneResultadosGeneralBalance(
            scriptParameters,
            auxiliaryRecords,
            tipo
          ) {
            var searchId;
        
            switch (tipo) {
              case 1: {
                //SALDOS 2
                searchId = "customsearch_ns_pe_eeff_tria_balanc_si_2"; //customsearch_pe_trial_balance_si_2
                break;
              }
              case 2: {
                //SALDOS 2 CON CLASE Y/O DPTO
                searchId = "customsearch_ns_pe_eeff_tri_bal_si_2cd"; //customsearch_ns_pe_trial_balance_si_2cd
                break;
              }
            }
        
            var searchLoad = search.load({
              id: searchId,
            });
            var filters = searchLoad.filters;
            var hoy = new Date();
            var f = format.parse({
              value: hoy,
              type: format.Type.DATE,
            });
            var filterOne = search.createFilter({
              name: "enddate",
              join: "accountingperiod",
              operator: search.Operator.ONORBEFORE,
              values: auxiliaryRecords.period.endDate,
            });
        
            var filterTwo = search.createFilter({
              name: "subsidiary",
              operator: search.Operator.ANYOF,
              values: scriptParameters.subsidiaryId,
            });
            filters.push(filterOne);
            filters.push(filterTwo);
            var initMinDoc = 0;
            var initMaxDoc = 1000;
            var resultSet = searchLoad.run(); //.each(function(result) {
            var busqStop = false;
            var superaMemoria = false;
            var filAuxiliar = 0;
        
            var ArrActivo = [
              10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28,
              30, 31, 32, 33, 34, 35, 36, 37, 38,
            ];
            var ArrPasivo = [
              40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57,
              58, 59, 19, 29, 39,
            ];
            var ArrGanancia = [70, 71, 72, 73, 75, 76, 77, 78];
            var ArrPerdida = [60, 61, 62, 63, 64, 65, 66, 67, 68, 74];
        
            //var existe=false
            while (!busqStop) {
              var result = resultSet.getRange({
                start: initMinDoc,
                end: initMaxDoc,
              });
              if (result != null && result != "") {
                var intLength = result.length;
                for (var i = 0; i < intLength; i++) {
                  // Cantidad de lienas
                  filAuxiliar++;
                  //var itemName1 = result[i].getValue(searchLoad.columns[0]);
                  var existe = false;
                  for (var j = 0; j < ArrData.length; j++) {
                    if (ArrData[j][0] == result[i].getValue(searchLoad.columns[0])) {
                      if (result[i].getValue(searchLoad.columns[1]) == ".00") {
                        ArrData[j][10] = 0;
                      } else {
                        ArrData[j][10] = result[i].getValue(searchLoad.columns[1]);
                      }
        
                      if (result[i].getValue(searchLoad.columns[2]) == ".00") {
                        ArrData[j][11] = 0;
                      } else {
                        ArrData[j][11] = result[i].getValue(searchLoad.columns[2]);
                      }
        
                      if (result[i].getValue(searchLoad.columns[3]) == ".00") {
                        ArrData[j][12] = 0;
                      } else {
                        ArrData[j][12] = result[i].getValue(searchLoad.columns[3]);
                      }
        
                      if (result[i].getValue(searchLoad.columns[4]) == ".00") {
                        ArrData[j][13] = 0;
                      } else {
                        ArrData[j][13] = result[i].getValue(searchLoad.columns[4]);
                      }
        
                      if (tipo == 2) {
                        ArrData[j][14] = result[i].getValue(searchLoad.columns[6]);
                        ArrData[j][15] = result[i].getValue(searchLoad.columns[7]);
                      }
        
                      existe = true;
                      break;
                    }
                  }
        
                  if (!existe) {
                    var ca = ArrData.length;
                    var ArrTemp = new Array();
                    ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
                    ArrTemp[1] = result[i].getValue(searchLoad.columns[5]);
                    ArrTemp[2] = 0;
                    ArrTemp[3] = 0;
                    ArrTemp[4] = 0;
                    ArrTemp[5] = 0;
                    ArrTemp[6] = 0;
                    ArrTemp[7] = 0;
                    ArrTemp[8] = 0;
                    ArrTemp[9] = 0;
                    /*ArrTemp[10] = result[i].getValue(searchLoad.columns[1]);
                                    ArrTemp[11] = result[i].getValue(searchLoad.columns[2]);
                                    ArrTemp[12] = result[i].getValue(searchLoad.columns[3]);
                                    ArrTemp[13] = result[i].getValue(searchLoad.columns[4]);*/
                    ArrTemp[10] = 0;
                    ArrTemp[11] = 0;
                    ArrTemp[12] = 0;
                    ArrTemp[13] = 0;
                    ArrData[ca] = ArrTemp;
                  }
                }
                // Quiebre de 1000 en 1000
                initMinDoc = initMaxDoc;
                initMaxDoc += 1000;
                if (intLength < 1000) {
                  busqStop = true;
                }
              } else {
                busqStop = true;
              }
            }
        
            return true;
          }

          function vincularSaldos(rubros, cuentasRubro, ArrData, ArrData2) {
            log.debug("cuentasRubro", cuentasRubro)
            var arrCuentas = new Array();
            var tempSubTotal = 0;
            var tempFE = 0;
            var Total = 0;
            const acumulador = {};
            const verificador = {};
            for (i = 0; i < rubros.length; i++) { // ANEXO 34
              var tipo = rubros[i].codigo;
              let terminaEnSToT = tipo.endsWith("ST") || tipo.endsWith("T");
              if (rubros[i].codigo == "2D01ST") {
                terminaEnSToT = false;
              }
              if (!terminaEnSToT) {
                for (j = 0; j < cuentasRubro.length; j++) { // RUBROS X CUENTAS
                  var tipo2 = cuentasRubro[j].codigo;
        
                  const terminaEnSToT2 = tipo2.endsWith("ST") || tipo2.endsWith("T");
        
                  if (terminaEnSToT2) { // Se obvia los "ST" O "T"
                    if (rubros[i].codigo!="2D01ST") {
                      continue;
                    }
                  }
                  // codigo del rubro          codigo del rubro
                  if (rubros[i].codigo == cuentasRubro[j].codigo) {
        
                    let hasDepart_o_Clase = cuentasRubro[j].departamento || cuentasRubro[j].clase ? true: false;
        
                    var ctas = cuentasRubro[j].cuenta;
                    ctas = ctas.split(",");
        
                    if (hasDepart_o_Clase) {
                      
                      var departamento = cuentasRubro[j].departamento.split(",");
                      var clase = cuentasRubro[j].clase.split(",");
                      
                      if (departamento.length && departamento[0]) {
                        
                        for (k = 0; k < ctas.length; k++) {
                          var primero = true;
                          for (let depa of departamento) {
        
                            let auxItem = {
                              codigo: cuentasRubro[j].codigo.toString(),
                              cuenta: ctas[k],
                              operacion: cuentasRubro[j].operacion,
                              naturaleza: cuentasRubro[j].naturaleza,
                              debehaber: cuentasRubro[j].debehaber,
                              departamento: depa,
                              clase: "",
                            };
                            arrCuentas.push(auxItem);
        
                            if(clase.length && clase[0]){
                              for (let clas of clase) {
                                auxItem = {
                                  codigo: cuentasRubro[j].codigo.toString(),
                                  cuenta: ctas[k],
                                  operacion: cuentasRubro[j].operacion,
                                  naturaleza: cuentasRubro[j].naturaleza,
                                  debehaber: cuentasRubro[j].debehaber,
                                  departamento: depa,
                                  clase: clas,
                                };
                                arrCuentas.push(auxItem);
                                if (primero) {
                                  for (let clas of clase) {
                                    auxItem = {
                                      codigo: cuentasRubro[j].codigo.toString(),
                                      cuenta: ctas[k],
                                      operacion: cuentasRubro[j].operacion,
                                      naturaleza: cuentasRubro[j].naturaleza,
                                      debehaber: cuentasRubro[j].debehaber,
                                      departamento: "",
                                      clase: clas,
                                    };
                                    arrCuentas.push(auxItem);
                                  }
                                  primero = false;
                                }
                              }
                            }
                          }
                        }
                      }else{
                        for (k = 0; k < ctas.length; k++) {
                          for (let clas of clase) {
                            auxItem = {
                              codigo: cuentasRubro[j].codigo.toString(),
                              cuenta: ctas[k],
                              operacion: cuentasRubro[j].operacion,
                              naturaleza: cuentasRubro[j].naturaleza,
                              debehaber: cuentasRubro[j].debehaber,
                              departamento: "",
                              clase: clas,
                            };
                            arrCuentas.push(auxItem);
                          }
                        }
                      }
                    } else {
                      for (k = 0; k < ctas.length; k++) {
                        let auxItem = {
                          codigo: cuentasRubro[j].codigo.toString(),
                          cuenta: ctas[k],
                          operacion: cuentasRubro[j].operacion,
                          naturaleza: cuentasRubro[j].naturaleza,
                          debehaber: cuentasRubro[j].debehaber,
                        };
                        arrCuentas.push(auxItem);
                      }
                    }
                  }
                }
              } else {
                let auxItem = { codigo: rubros[i].codigo.toString(), cuenta: "" };
                arrCuentas.push(auxItem);
              }
            }
            log.debug("arrCuentas", arrCuentas);
            //log.debug("ArrData", ArrData) //300
            log.debug("ArrData2", ArrData2);
        
        
            var sumatoriaSubTotal=0;
            var sumatoriaMovimienyoSaldoAcu=0;
            var cuentaExtra = '';
        
            for (let i = 0; i < arrCuentas.length; i++) {
        
              var tempCodigo = arrCuentas[i].codigo;
              const terminaEnSToT = tempCodigo.endsWith("ST") || tempCodigo.endsWith("T"); // por rubro
              if (!acumulador.hasOwnProperty(tempCodigo)) {
                acumulador[tempCodigo] = {  // Por codigo del rubro
                  total: 0,
                };
                //log.debug(tempCodigo, acumulador)
              }
              if (!verificador.hasOwnProperty(tempCodigo)) {
                verificador[tempCodigo] = { 
                  depoclas : arrCuentas[i].departamento || arrCuentas[i].clase ? true: false
                };
              }
        
              //COMIENZA
              if (verificador[tempCodigo].depoclas || arrCuentas[i].codigo === "2D0301") {  // agrupado por codigo de rubro, tiene o no depart o clase?
                
                
                var opcion = [];
                opcion[0] = (arrCuentas[i].departamento && arrCuentas[i].clase) ? true: false;  // Recordar
                opcion[1] = arrCuentas[i].clase ? true: false;
                opcion[2] = arrCuentas[i].departamento ? true: false;
        
                var caso  = 3;
        
                if (arrCuentas[i].codigo != "2D0301")
                {
                  for (let p = 0; p < opcion.length; p++) {
                    if(opcion[p]){
                      caso=p;
                      break;
                    }
                  }
                }
                else
                {
                  caso=2;  // Departamento
                }
        
                for (let j = 0; j < ArrData2.length; j++) {
                  var cumple = false;
                  
                  if ((ArrData2[j][0] && (ArrData2[j][departCol] || ArrData2[j][claseCol] )) || arrCuentas[i].codigo === "2D0301" ) {  // 14 - 15
                    //const empiezaEnCodeCuenta = ArrData2[j][0].startsWith(arrCuentas[i].cuenta); // 80 -> 8011101
                    
                    if (arrCuentas[i].cuenta == ArrData2[j][0]) { 
                      /*if (arrCuentas[i].codigo === "2D0301" && !ArrData2[j][departCol]) {
                        log.debug(arrCuentas[i].codigo + " - " + ArrData2[j][departCol], arrCuentas[i]);
                      }*/
                      //log.debug("ArrData2[j][0]",arrCuentas[i].cuenta+" - "+arrCuentas[i].departamento+" - "+arrCuentas[i].clase);
                      //if (tempCodigo != "2D0301") {
                        
                      switch(caso){
                          case 0:
                            if (ArrData2[j][departCol] && ArrData2[j][claseCol]) {
                              if (ArrData2[j][departCol] == arrCuentas[i].departamento && ArrData2[j][claseCol] == arrCuentas[i].clase) {
                                cumple = true;
                              }
                            }
                          break;
                          case 1:
                            //if (!ArrData2[j][departCol] && ArrData2[j][claseCol]) {
                              if (ArrData2[j][claseCol] == arrCuentas[i].clase) {
                                cumple = true;
                              }
                            //}
                          break;
                          case 2:
                            //log.debug(ArrData2[j][departCol] +" - " + ArrData2[j][claseCol], arrCuentas[i].departamento);
                            //if (ArrData2[j][departCol] && !ArrData2[j][claseCol]) { // NO ENTRA AQUI
                             
                                
                              if (ArrData2[j][departCol] == arrCuentas[i].departamento || (arrCuentas[i].codigo == "2D0301" && !ArrData2[j][departCol] && cuentaExtra != arrCuentas[i].cuenta)) {
                                
                                cumple = true;
                                if(arrCuentas[i].codigo == "2D0301" && !ArrData2[j][departCol] && cuentaExtra == arrCuentas[i].cuenta){
                                  cumple = false;
                                }
                                if(arrCuentas[i].codigo == "2D0301" && !ArrData2[j][departCol] && cuentaExtra != arrCuentas[i].cuenta){
                                  cuentaExtra = arrCuentas[i].cuenta;
                                }
                              }
                            
                            //}
                          break;
                        }
                      //}else{
                        //cumple = true;
                      //}
                      
                      if (cumple) {
        
                        if (!terminaEnSToT || tempCodigo=="2D01ST") {
                          var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
                          if (arrCuentas[i].operacion == "1") { 
                            // Operacion suma, campo obligatorio
                            if (arrCuentas[i].naturaleza == "2") { 
                              // Si es Saldo, campo obligatorio
                              switch (DEBE_O_Haber) {
                                case "1": // Debe
                                  acumulador[tempCodigo].total += Number(
                                    ArrData2[j][saldoColDebe]  // 8
                                  );
                                  tempSubTotal += Number(ArrData2[j][saldoColDebe]);
                                  break;
                                case "2": // Haber
                                  acumulador[tempCodigo].total += Number(
                                    ArrData2[j][saldoColHaber] // 9
                                  );
                                  tempSubTotal += Number(ArrData2[j][saldoColHaber]);
                                  break;
                                case "3": // Debe y Haber
                                  acumulador[tempCodigo].total +=
                                    Number(ArrData2[j][saldoColDebe]) -
                                    Number(ArrData2[j][saldoColHaber]);
                                  tempSubTotal += Number(ArrData2[j][saldoColDebe]) - Number(ArrData2[j][saldoColHaber]);
                                  break;
                              }
                            } else if (arrCuentas[i].naturaleza == "1") { 
                              // Si es Movimiento, campo obligatorio
                              switch (DEBE_O_Haber) {
                                case "1": // Debe
                                  acumulador[tempCodigo].total += Number(
                                    ArrData2[j][movColDebe] // 4
                                  );
                                  tempSubTotal += Number(ArrData2[j][movColDebe]);
                                  break;
                                case "2": // Haber
                                  acumulador[tempCodigo].total += Number(
                                    ArrData2[j][movColHaber] // 5
                                  );
                                  tempSubTotal  += Number(ArrData2[j][movColHaber]);
                                  break;
                                case "3": // Debe y Haber
                                  if (arrCuentas[i].codigo == "2D0301" && !ArrData2[j][departCol] ){
                                    departExtra += Number(ArrData2[j][movColDebe]) - Number(ArrData2[j][movColHaber]);
                                    log.debug(ArrData2[j][departCol]  + " - " + ArrData2[j][movColDebe] + " - " + ArrData2[j][movColHaber] , arrCuentas[i])
                                  }
                                  acumulador[tempCodigo].total += Number(ArrData2[j][movColDebe]) - Number(ArrData2[j][movColHaber]);
                                  tempSubTotal += Number(ArrData2[j][movColDebe]) - Number(ArrData2[j][movColHaber]);
                                  break;
                              }
                            }
                          } else if (arrCuentas[i].operacion == "2") {
                            // Operacion resta
                            if (arrCuentas[i].naturaleza == "2") {
                              // Si es Saldo, campo obligatorio
                              switch (DEBE_O_Haber) {
                                case "1": // Debe
                                  acumulador[tempCodigo].total -= Number(
                                    ArrData2[j][saldoColDebe]
                                  );
                                  tempSubTotal -= Number(ArrData2[j][saldoColDebe]);
                                  break;
                                case "2": // Haber
                                  acumulador[tempCodigo].total -= Number(
                                    ArrData2[j][saldoColHaber]
                                  );
                                  tempSubTotal -= Number(ArrData2[j][saldoColHaber]);
                                  break;
                                case "3": // Debe y Haber
                                  acumulador[tempCodigo].total -=
                                    Number(ArrData2[j][saldoColDebe]) -
                                    Number(ArrData2[j][saldoColHaber]);
                                  tempSubTotal -= Number(ArrData2[j][saldoColDebe]) - Number(ArrData2[j][saldoColHaber]);
                                  break;
                              }
                            } else if (arrCuentas[i].naturaleza == "1") {
                              // Si es Movimiento, campo obligatorio
                              switch (DEBE_O_Haber) {
                                case "1": // Debe
                                  acumulador[tempCodigo].total -= Number(
                                    ArrData2[j][movColDebe]
                                  );
                                  tempSubTotal -= Number(ArrData2[j][movColDebe]);
                                  break;
                                case "2": // Haber
                                  acumulador[tempCodigo].total -= Number(
                                    ArrData2[j][movColHaber]
                                  );
                                  tempSubTotal -= Number(ArrData2[j][movColHaber]);
                                  break;
                                case "3": // Debe y Haber
                                  acumulador[tempCodigo].total -=
                                    Number(ArrData2[j][movColDebe]) -
                                    Number(ArrData2[j][movColHaber]);
                                  tempSubTotal -= Number(ArrData2[j][movColDebe]) - Number(ArrData2[j][movColHaber]);
                                  break;
                              }
                            }
                          }
                        }
                        
                        if (tempCodigo!="2D01ST") {
                          if (tempCodigo.endsWith("ST")) {
                            acumulador[tempCodigo].total = tempFE + tempSubTotal; // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
                            if (tempSubTotal) {
                              log.debug( "CON", tempSubTotal + " - " + tempFE);
                              tempFE = tempSubTotal;
                            }
                            Total += tempSubTotal;
                            tempSubTotal = 0;
                          }
                
                          /*if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
                            // mientras que sea un T
                            acumulador[tempCodigo].total += Total;
                            Total = 0;
                            
                          }*/
                        }
                      }   
                    }
                  }
                }
              }else{
                
                //const codigoCuenta = arrCuentas[i].cuenta.toString();
        
                for (let j = 0; j < ArrData.length; j++) {
                  
                  if (ArrData[j][0]) {
                    //const empiezaEnCodeCuenta = ArrData[j][0].startsWith(codigoCuenta); // 80 -> 8011101
                    if (arrCuentas[i].cuenta == ArrData[j][0]) {
        
                      if (!terminaEnSToT || tempCodigo=="2D01ST") {
                        var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
          
                        if (arrCuentas[i].operacion == "1") { 
                          // Operacion suma, campo obligatorio
                          if (arrCuentas[i].naturaleza == "2") {
                            // Si es Saldo, campo obligatorio
                            switch (DEBE_O_Haber) {
                              case "1": // Debe
                                acumulador[tempCodigo].total += Number(
                                  ArrData[j][saldoColDebe]
                                );
                                tempSubTotal += Number(ArrData[j][saldoColDebe]);
                                break;
                              case "2": // Haber
                                acumulador[tempCodigo].total += Number(
                                  ArrData[j][saldoColHaber]
                                );
                                tempSubTotal += Number(ArrData[j][saldoColHaber]);
                                break;
                              case "3": // Debe y Haber
                                acumulador[tempCodigo].total +=
                                  Number(ArrData[j][saldoColDebe]) -
                                  Number(ArrData[j][saldoColHaber]);
                                tempSubTotal += Number(ArrData[j][saldoColDebe]) - Number(ArrData[j][saldoColHaber]);
                                break;
                            }
                          } else if (arrCuentas[i].naturaleza == "1") {  //ESTAMOS ACÁ
                            // Si es Movimiento, campo obligatorio
            
                            switch (DEBE_O_Haber) {
                              case "1": // Debe
                                acumulador[tempCodigo].total += Number(ArrData[j][movColDebe]);
                                tempSubTotal+= Number(ArrData[j][movColDebe]);
                                break;
                              case "2": // Haber
                                acumulador[tempCodigo].total += Number(ArrData[j][movColHaber]);
                                tempSubTotal += Number(ArrData[j][movColHaber]);
                                break;
                              case "3": // Debe y Haber
                                acumulador[tempCodigo].total += Number(ArrData[j][movColDebe]) - Number(ArrData[j][movColHaber]);
                                tempSubTotal += Number(ArrData[j][movColDebe]) - Number(ArrData[j][movColHaber]);
                                break;
                            }
                          }
                        } else if (arrCuentas[i].operacion == "2") {
                          // Operacion resta
                          if (arrCuentas[i].naturaleza == "2") {
                            // Si es Saldo, campo obligatorio
                            switch (DEBE_O_Haber) {
                              case "1": // Debe
                                acumulador[tempCodigo].total -= Number(
                                  ArrData[j][saldoColDebe]
                                );
                                tempSubTotal -= Number(ArrData[j][saldoColDebe]);
                                break;
                              case "2": // Haber
                                acumulador[tempCodigo].total -= Number(
                                  ArrData[j][saldoColHaber]
                                );
                                tempSubTotal -= Number(ArrData[j][saldoColHaber]);
                                break;
                              case "3": // Debe y Haber
                                acumulador[tempCodigo].total -=
                                  Number(ArrData[j][saldoColDebe]) -
                                  Number(ArrData[j][saldoColHaber]);
                                tempSubTotal -= Number(ArrData[j][saldoColDebe]) - Number(ArrData[j][saldoColHaber]);
                                break;
                            }
                          } else if (arrCuentas[i].naturaleza == "1") {
                            // Si es Movimiento, campo obligatorio
                            switch (DEBE_O_Haber) {
                              case "1": // Debe
                                acumulador[tempCodigo].total -= Number(
                                  ArrData[j][movColDebe]
                                );
                                tempSubTotal -= Number(ArrData[j][movColDebe]);
                                break;
                              case "2": // Haber
                                acumulador[tempCodigo].total -= Number(
                                  ArrData[j][movColHaber]
                                );
                                tempSubTotal -= Number(ArrData[j][movColHaber]);
                                break;
                              case "3": // Debe y Haber
                                acumulador[tempCodigo].total -=
                                  Number(ArrData[j][movColDebe]) -
                                  Number(ArrData[j][movColHaber]);
                                tempSubTotal -= Number(ArrData[j][movColDebe]) - Number(ArrData[j][movColHaber]);
                                break;
                            }
                          }
                        }
                        var test = false;
                        if (acumulador[tempCodigo].total) {
                          //log.debug( tempCodigo + " - " + codigoCuenta, tempSubTotal);
                          test = true;
                        }
                        
                      }
                      
                      if (tempCodigo!="2D01ST") {
                        if (tempCodigo.endsWith("ST")) {
                          if (tempCodigo == "2D04ST" && test) {
                            //log.debug( tempCodigo, tempSubTotal);
                            test = false;
                          }
                          acumulador[tempCodigo].total = tempFE + tempSubTotal; // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
                          if (tempSubTotal) {
                            log.debug(acumulador[tempCodigo].total , tempSubTotal + " - " + tempFE)
                            tempFE = tempSubTotal;
                          }
                          
                          
                          Total += tempSubTotal;
                          tempSubTotal = 0;
                        }
        
                        /*if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
                          // mientras que sea un T
                          acumulador[tempCodigo].total += Total;
                          Total = 0;
                        }*/
                      }
                    }
                    
                  }
                }
              }
        
              /*if (terminaEnSToT || tempCodigo=="2D01ST") //es subtotal o total
                   {
                      sumatoriaSubTotal+= tempSubTotal;
        
                   }
                   else
                   {
                    //es movimiento o saldo
                    sumatoriaMovimienyoSaldoAcu+=parseFloat(arrCuentas[i].debehaber);
                  }
                  
                  log. debug('sumatoriaSubTotal', sumatoriaSubTotal);
                  log. debug('sumatoriaMovimienyoSaldoAcu', sumatoriaMovimienyoSaldoAcu);*/
        
        
            
            
            }
        
            //ACTUALIZAR TOTALIZACIÓN
            //ACTUALIZAR TOTALIZACIÓN
            const totalizadoFinal = {};
            var i=0;
            var ultimoSubtotal=0;
            var movimientoAcumulado=0;
            for (const key in acumulador) {
              if (acumulador.hasOwnProperty(key)) {
                  //const total = parseFloat(acumulador[key].total).toFixed(2);
                  const total = acumulador[key].total * -1;
                  //console.log("Llave:", key, "| Total:", total);
                  if (i===0)
                  {
                    totalizadoFinal[key] = {"total": total};
                    ultimoSubtotal=total;
                  }
                  else
                  {
                    //SE EVALUA SI ES TOTAL / SUBTOTAL O MOVIMIENTO
                    if (key.substring(key.length - 2)==="ST")
                    { 
                      //ES SUBTOTAL
                      log.debug('subtotal', ultimoSubtotal + ' - ' + movimientoAcumulado);
                      totalizadoFinal[key]={"total": ultimoSubtotal + movimientoAcumulado};
                      ultimoSubtotal=ultimoSubtotal+movimientoAcumulado;
                      movimientoAcumulado=0;
                    }
                    else{
                      totalizadoFinal[key]={"total": total};
                      movimientoAcumulado+=total;
                    }
                  }
              }
              i+=1;
            }
        
            log.debug('acumulador', acumulador);
            log.debug('totalizadoFinal', totalizadoFinal);
            log.debug('suma de departExtra', departExtra);
            //return acumulador;
        
            return totalizadoFinal;
          }
        
          function separarCuentas(cuentasRubro){
            let arr = [];
            for (let i = 0; i < cuentasRubro.length; i++) {
              let cuentas = cuentasRubro[i].cuenta.split(",");
              for (let j = 0; j < cuentas.length; j++) {
                let account = search.lookupFields({
                  type: search.Type.ACCOUNT,
                  id: cuentas[j],
                  columns: ["number"],
                });
                arr.push({
                  codigo: cuentasRubro[i].codigo,
                  cuenta: account.number,
                  operacion: cuentasRubro[i].operacion,
                  naturaleza: cuentasRubro[i].naturaleza,
                  debehaber: cuentasRubro[i].debehaber,
                  departamento: cuentasRubro[i].departamento,
                  clase: cuentasRubro[i].clase
                })
              }
            }
            log.debug("cuentas separadas", arr)
            return arr;
          }

        function crearJournal(idSubsidiaria, fecha, periodo, memo, moneda, approvalStatus, isClosingJournal, isOpeningJournal, data) {
            log.debug({
                title: 'Crear Journal - Parametros obtenidos',
                details: 'idSubsidiaria: ' + idSubsidiaria + ' - ' + 'fecha: ' + fecha + ' - ' + 'idPeriodo: ' + periodo + ' - ' + 'idMoneda: ' + moneda + ' - ' + 'memo: ' + memo
            });
 
            var parseDate = format.parse({
                value: fecha,
                type: format.Type.DATE
            }); 
            
            log.debug('Fecha:', parseDate); 
          
             
            /*
            CABECERA:
            IDPERIODO|MEMO|IDMONEDA|FECHA|IDSUBSIDIARIA
            */
            /*log.debug({
                title: 'Entry',
                details: 'Crear Journal'
            });*/ 
            var journalRecord = record.create({
                type: record.Type.JOURNAL_ENTRY,
                isDynamic: true 
            });
            journalRecord.setValue({
                fieldId: 'subsidiary',
                value: idSubsidiaria
            });
            journalRecord.setValue({
                fieldId: 'trandate',
                //value: new Date() // Fecha del asiento contable, se debe establecer al 31/12 del año seleccionado
                //value: fecha,
                value: parseDate
            });
            journalRecord.setValue({
                fieldId: 'currency',
                value: moneda
            });
            journalRecord.setValue({
                fieldId: 'postingperiod',
                value: periodo
                //value: data.memo // Descripción o memo del asiento contable, "Asiento de Cancelacion"
            });

            journalRecord.setValue({
                fieldId: 'memo',
                value: memo
                //value: data.memo // Descripción o memo del asiento contable, "Asiento de Cancelacion"
            });

          journalRecord.setValue({
                fieldId: 'approvalstatus',
                value: approvalStatus 
            });

            journalRecord.setValue({
                fieldId: 'custbody_ns_closing_journal',
                value: isClosingJournal
            });

            journalRecord.setValue({
                fieldId: 'custbody_ns_opening_journal',
                value: isOpeningJournal
            });

            


            log.debug('Guardar - Cabecera:', idSubsidiaria + ' - ' + fecha + ' - ' + periodo + ' - ' + memo + ' - ' + moneda);
            log.debug('Guardar - Total Detalle:', data.length);


            /*
            DETALLE:
            IDCUENTA|DEBE|HABER|MEMO|DPTO|CLASE|UBICACION
            */
            for (var i = 0; i < data.length; i++) {
                //log.debug('Linea0 ' + i, data[i]);
                //new line again
                journalRecord.selectNewLine({
                    sublistId: "line",
                });

                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "account",
                    value: data[i][0],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "account_display",
                    value: data[i][1],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "debit",
                    value: data[i][2],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "credit",
                    value: data[i][3],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "memo",
                    value: data[i][4],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "department",
                    value: data[i][5],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "class",
                    value: data[i][6],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "location",
                    value: data[i][7],
                });
                try{
                    journalRecord.setCurrentSublistValue({
                        sublistId: "line",
                        fieldId: "cseg_kp_actividda",
                        value: data[i][8],
                    }); 
                } catch (err){
                    log.error('err-actividad', err)
                }
                //close of line
                journalRecord.commitLine({
                    sublistId: "line",
                });
 
            }

            // Guardar el registro de asiento contable
            var recordId = journalRecord.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });

            return recordId;

        }
        function eliminarJournal(id) {
            try {
                record.delete({
                    type: record.Type.JOURNAL_ENTRY,
                    id: id
                });

                return true;
            } catch (error) {
                log.debug('Error al eliminar el asiento contable:', error);
                return false;
            }

        }

        function obtenerJournal(journalId){
        var journalRecord = record.load({
            type: record.Type.JOURNAL_ENTRY,
            id: journalId
          });

          return journalRecord;
        
          
        }
        return {
            beforeLoad: beforeLoad,
            generarLibro: generarLibro,
        };
    });