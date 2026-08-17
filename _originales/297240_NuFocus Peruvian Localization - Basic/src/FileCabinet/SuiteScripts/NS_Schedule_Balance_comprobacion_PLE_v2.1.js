/**
 *@NApiVersion 2.1
 *@NScriptType ScheduledScript
 */

 define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/format", "N/config"],
 function (search, record, runtime, log, file, format, config) {

     let currentScript = runtime.getCurrentScript();
     const MAX_FILE_SIZE = 9400000;
     const MAX_REMAINING_USAGE = 300;
     const MAX_PAGINATION_SIZE = 1000;
     const TRIAL_BALANCE_SEARCH_ID = "customsearch_ns_pe_trial_balance_si_ple";
     const MOVEMENTS_SEARCH_ID = "customsearch_ns_pe_trial_balance_ple";
     const SHOW_MULTIBOOKNAME = true;

     const execute = (context) => {
         try {
             let environmentFeatures = getEnviromentFeatures();
             let scriptParameters = getScriptParameters(environmentFeatures);
             log.error("scriptParameters", scriptParameters);
             let auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
             log.error("getAuxiliaryRecords", auxiliaryRecords);
             //var accounts = ['10','11','12','13','14','15','16','17','18','20','21','22','23','24','25','26','27','28','30','31','32','33','34','35','36','37','38','40'];
             //var accounts = ['42','43','44','45','46','47','48','49','50','51','52','53','54','55','56','57','58','59','19','29','39','70','71','72','73','75','76','77','78','61','60','62','63','64','65','66','67','68','69','74'];
             //var accounts = ['10','11','12','13','14','15','16','17','18','20','21','22','23','24','25','26','27','28','30','31','32','33','34','35','36','37','38','40','42','43','44','45','46','47','48','49','50','51','52','53','54','55','56','57','58','59','19','29','39','70','71','72','73','75','76','77','78','61','60','62','63','64','65','66','67','68','69','74'];
             //var accounts = ['10','11','12','13','14','15','16','17','18','20','21','22','23','24','25','26','27','28','30','31','32','33','34','35','36','37','38','40','41','42','43','44','45','46','47','48','49','50','51','52','53','54','55','56','57','58','59','19','29','39','70','71','72','73','75','76','77','78','61','60','62','63','64','65','66','67','68','69','74'];
             //var accountIds = findAccountsByMultipleAccounts(accounts,scriptParameters.subsidiaryId,scriptParameters.context);
             //log.debug('accountIds',accountIds);
             //let accountTrialBalanceJson = getAccountTrialBalance(scriptParameters, environmentFeatures, auxiliaryRecords);
             var accountsSearch5678=['5','6','7','8'];
             var accountSearch5678Ids=findAccountsByMultipleAccounts(accountsSearch5678,scriptParameters.subsidiaryId,scriptParameters.context);
             log.debug('accountSearch5678Ids',accountSearch5678Ids);
             log.debug('accountSearch5678Ids - lenght',accountSearch5678Ids.length);
             var accountSearch5=['5'];
             var accountSearch5Ids=findAccountsByMultipleAccounts(accountSearch5,scriptParameters.subsidiaryId,scriptParameters.context);
             log.debug('accountSearch5Ids',accountSearch5Ids);
             log.debug('accountSearch5Ids - lenght',accountSearch5Ids.length);
             var accountSearch678=['6','7','8'];
             var accountSearch678Ids=findAccountsByMultipleAccounts(accountSearch678,scriptParameters.subsidiaryId,scriptParameters.context);
             log.debug('accountSearch678Ids',accountSearch678Ids);
             log.debug('accountSearch678Ids - lenght',accountSearch678Ids.length);
             if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
             
             //var accountIds = findAccountsByMultipleAccounts(accounts, scriptParameters.subsidiaryId, scriptParameters.context);
             let accountTrialBalanceJson = getAccountTrialBalance(scriptParameters, environmentFeatures, auxiliaryRecords,accountSearch5678Ids, accountSearch5Ids);
             if (Array.isArray(accountSearch678Ids)) {
                 //log.debug('accountIds', accountIds);
                 getAccountMovements(scriptParameters, environmentFeatures, accountTrialBalanceJson, accountSearch678Ids);
             } else {
                 log.error('Error: accountId no es un array');
             } 
            //let accountTrialBalanceJson = getAccountTrialBalance(scriptParameters, environmentFeatures, auxiliaryRecords,accountIds);
            //getAccountMovements(scriptParameters, environmentFeatures, auxiliaryRecords, accountTrialBalanceJson,accountIds);
             
             //getOtherColumns(scriptParameters, environmentFeatures, auxiliaryRecords, accountTrialBalanceJson); 
             
             //log.debug('accountIds',accountIds);
             let fileContent = getFileContent(auxiliaryRecords, scriptParameters, accountTrialBalanceJson);
             saveFile(scriptParameters, environmentFeatures, auxiliaryRecords, fileContent);
             //getTransactionData(scriptParameters, environmentFeatures, auxiliaryRecords);
         } catch (error) {
             log.error("error", error);
         }
     }

     const getEnviromentFeatures = () => {
         let features = {};
         features.hasSubsidiaries = runtime.isFeatureInEffect({
             feature: "SUBSIDIARIES"
         });
         features.isMultibookingEnabled = runtime.isFeatureInEffect({
             feature: "MULTIBOOK"
         });
         features.hasSuiteTax = runtime.isFeatureInEffect({
            feature: "TAX_OVERHAULING"
         });
         return features;
     }

     const getScriptParameters = (environmentFeatures) => {
         let scriptParameters = {};
         scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_bal_comp_subsidia");
         scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_bal_comp_period");
         scriptParameters.format = currentScript.getParameter("custscript_ns_ple_bal_comp_formato");
         scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
         scriptParameters.accbook = currentScript.getParameter("custscript_ns_ple_bal_comp_accbook");
         //scriptParameters.context = currentScript.getParameter("custscript_ns_ple_bal_comp_contexto");
         scriptParameters.context = currentScript.getParameter("custscript_ns_ple_14_context");

         log.error("scriptParameters", scriptParameters);
         return scriptParameters;
     }

     const getAuxiliaryRecords = (environmentFeatures, scriptParameters) => {
         let auxiliaryFields = {};

         auxiliaryFields.subsidiary = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, environmentFeatures.hasSuiteTax, scriptParameters.subsidiaryId);

         auxiliaryFields.period = getPeriodRecord(scriptParameters.periodId);

         if (scriptParameters.accbook!=null)
            auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
        else
            auxiliaryFields.multibookname='';

         return auxiliaryFields;
     }

     const getMultibookName = (InternalId) => {

         var accountingBookSearch = search.create({
             type: 'accountingbook',
             columns: ['internalid', 'name'],
             filters: [
                 search.createFilter({
                     name: 'internalid',
                     operator: search.Operator.IS,
                     values: InternalId
                 })
             ],
         });
         // var accountIds = []
         var bookName = ""
         accountingBookSearch.run().each(function(result){
                 bookName = result.getValue('name');
                 // log.debug('bookName1', bookName)
                 return true
             });
         
         // log.debug('bookName2', bookName)
         // log.debug('searchResults', searchResults)
         return bookName
     }

     function findAccountsByMultipleAccounts(Accounts, subsidiary, context) {
         var accountIds = [];
         
         var accountSearch;
         var accountsStr = "";
         log.debug(accountsStr)
 
         for (var i = 0; i < Accounts.length; i++) {
             if(i < Accounts.length - 1){
             accountsStr = accountsStr + "'" + Accounts[i] + "', ";
             } 
             else{
                 accountsStr = accountsStr + "'" + Accounts[i] + "'";
             }
         }
         //log.debug('findAccountsByMultipleAccounts - accountsStr.length', Accounts[i].length);
         // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los primeros dígitos.
         //var formulaTextAccounts='CASE WHEN (SUBSTR({number},1,1) IN ('+ accountsStr + ') AND LENGTH(number)> 4) THEN 1 ELSE 0 END';
         var formulaTextAccounts='CASE WHEN SUBSTR({number}, 1, 1) IN ('+ accountsStr + ') AND LENGTH(TO_CHAR({number})) > 4 THEN 1 ELSE 0 END'
         //"CASE WHEN SUBSTR({account.number},1,1) IN ('5', '6', '7', '8') THEN 1 ELSE 0 END"
 
         for (var i = 0; i < Accounts.length; i++) {
             //FILTROS (ORDEN)
             //1. SUBSIDIARIA (SI EXISTE)
             //2. custrecord_ns_localbook 
             //3.1 SI TIENE CONTEXTO, CONTEXTO Y NUMERO LOCALIZADO
             //3.2 NO TIENE CONTEXTO, EL NUMERO DE LA CUENTA
 
             if (subsidiary!=null)
             {
                 var accountSearch = search.create({
                     type: search.Type.ACCOUNT,
                     filters: [
                         search.createFilter({
                             name: 'subsidiary',
                             operator: search.Operator.ANYOF,
                             values: subsidiary
                         }),
                     search.createFilter({
                             name: 'custrecord_ns_localbook',
                             operator: search.Operator.IS,
                             values: true
                         })
                     ],
                     columns: ['internalid']
                 });
             }
             else
             {
                 var accountSearch = search.create({
                     type: search.Type.ACCOUNT,
                     filters: [
                     search.createFilter({
                             name: 'custrecord_ns_localbook',
                             operator: search.Operator.IS,
                             values: true
                         })
                     ],
                     columns: ['internalid']
                 });
             }
 
             //log.debug('Subsidiary', subsidiary);
 
             //EVALUAR SI INSTANCIA MANEJA CONTEXTO
             if (context!=null)
             {
                 log.debug('ContextFilter', context);
                 //AGREGAR EL FILTRO DE CONTEXTO
                 
                 var contextFilter = search.createFilter({
                     name: 'accountingcontext',
                     //join: 'accountingtransaction',
                     operator: search.Operator.IS,
                     values: [context]
                 });
                 accountSearch.filters.push(contextFilter);
 
                 //AGREGA FILTRO DE NUMERO DE CUENTA LOCALIZADO
                 var contextFilter2 = search.createFilter({
                     name: 'localizednumber',
                     operator: search.Operator.STARTSWITH,
                     values: Accounts[i]
                 });
                 accountSearch.filters.push(contextFilter2);
 
             }
             else
             {
                //var formula = "CASE WHEN SUBSTR({number},1,1) IN ('5', '6', '7', '8') AND LENGTH({number}) > 4 THEN 'T' ELSE 'F' END";
                /*
                log.debug('Texto formula',formulaTextAccounts);
                accountSearch.filters.push(search.createFilter({
                    name: 'formulatext',
                    formula: formula,
                    operator: search.Operator.IS,
                    //operator: 'any',
                    values: 'T'
                }));*/
                


                 var contextFilter2 = search.createFilter({
                     name: 'number',
                     operator: search.Operator.STARTSWITH,
                     values: Accounts[i]
                 });

                 accountSearch.filters.push(contextFilter2);

                 var formula = "CASE WHEN LENGTH({number}) > 4 THEN 'T' ELSE 'F' END";

                 accountSearch.filters.push(search.createFilter({
                    name: 'formulatext',
                    formula: formula,
                    operator: search.Operator.IS,
                    values: 'T'
                }));

             }
             
             log.debug("Número de cuenta",Accounts[i]);

             
 
             accountSearch.run().each(function(result) {
                 var accountId = result.getValue('internalid');
                 accountIds.push(accountId);
                 return true; // Continúa procesando los resultados.
             });
             log.debug("Cuentas de este número",accountIds);
         }
         //log.debug('Texto formula',formulaTextAccounts);
 
         return accountIds;
     }

     const getSubsidiaryRecord = (hasSubsidiariesFeature, hasSuiteTax, subsidiaryId) => {
         let subsidiaryRecord = {
             taxidnum: "",
             name: "",
             legalname: ""
         };
         try {
             if (hasSubsidiariesFeature) {
                 if (!subsidiaryId) return subsidiaryRecord;
                 let taxColumn = hasSuiteTax ? "taxregistrationnumber" : "taxidnum";
                 let subsidiarySearch = search.lookupFields({
                     type: search.Type.SUBSIDIARY,
                     id: subsidiaryId,
                     columns: [taxColumn, "name", "legalname"]
                 });
                 subsidiaryRecord.taxidnum = subsidiarySearch[taxColumn];
                 subsidiaryRecord.name = subsidiarySearch.name;
                 subsidiaryRecord.legalname = subsidiarySearch.legalname;
             } else {
                 let company = config.load({
                     type: config.Type.COMPANY_INFORMATION
                 });
                 subsidiaryRecord.taxidnum = company.getValue("employerid");
                 subsidiaryRecord.name = "";
                 subsidiaryRecord.legalname = "";
             }
         } catch (error) {
             log.error("An error was found in [getSubsidiaryRecord]", error);
         }
         return subsidiaryRecord;
     }

     const getPeriodRecord = (periodId) => {
         let periodRecord = {
             endDate: "",
             startDate: "",
             periodYear: "",
             periodIdForLog: ""
         };
         try {
             let periodSearch = search.lookupFields({
                 type: search.Type.ACCOUNTING_PERIOD,
                 id: periodId,
                 columns: ['startdate']
             });
             let startDate = format.parse({
                 value: periodSearch.startdate,
                 type: format.Type.DATE
             });
             let periodYear = startDate.getFullYear();
             let periodEndDate = new Date(periodYear, 11, 31);
             let periodStartDate = new Date(periodYear, 0, 1);
             periodRecord.periodYear = periodYear;
             periodRecord.endDate = format.format({
                 value: periodEndDate,
                 type: format.Type.DATE
             });
             periodRecord.startDate = format.format({
                 value: periodStartDate,
                 type: format.Type.DATE
             })
             periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
         } catch (error) {
             log.error("An error was found in [getPeriodRecord]", error);
         }
         return periodRecord;
     }

     function getPeriodForLog(periodEndDate) {
         log.error("periodEndDate", periodEndDate);
         var resultSearch = search.create({
             type: "accountingperiod",
             filters: [
                 ["enddate", "on", periodEndDate]
             ],
             columns: [
                 search.createColumn({
                     name: "internalid",
                     sort: search.Sort.DESC,
                     label: "Internal ID"
                 })
             ]
         }).run().getRange(0, 10);
         var periodId = resultSearch[0].getValue(resultSearch[0].columns[0]);
         log.error("periodId", periodId);
         return periodId;
     }

     const createLogRecord = (scriptParameters, hasSubsidiariesFeature, auxiliaryRecords) => {
         let logRecord = record.create({
             type: "customrecord_ns_custrec_gen_logs"
         });

         if (hasSubsidiariesFeature) {
             logRecord.setValue("custrecord_ns_subsidiary_log", scriptParameters.subsidiaryId);
         }

         logRecord.setValue("custrecord_ns_report_log", "Procesando...");
         logRecord.setValue("custrecord_ns_status_log", "Procesando...");
         logRecord.setValue("custrecord_ns_file_cabinet_log", "");
         logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Balance de Comprobación");
         var reportName = 'Libro de Inv. y Bal - Balance de Comprobación';
         if(SHOW_MULTIBOOKNAME){
             log.debug('auxiliaryRecords',auxiliaryRecords);
             reportName += ' - ' + auxiliaryRecords.multibookname 
         }
         logRecord.setValue("custrecord_ns_book_log", reportName);
         logRecord.setValue("custrecord_ns_periodo_log", auxiliaryRecords.period.periodIdForLog);
         return logRecord.save();
     }

     const getAccountTrialBalance = (scriptParameters, environmentFeatures, auxiliaryRecords, accountSearch5678Ids, accountSearch5Ids) => {
         let accountTrialBalanceJson = {};
         let savedSearch = search.load({ id: "customsearch_ns_pe_trial_balance_si_ple" });

         if (environmentFeatures.hasSubsidiaries) {
             let subsidiaryFilter = search.createFilter({
                 name: "subsidiary",
                 operator: search.Operator.ANYOF,
                 values: scriptParameters.subsidiaryId
             });
             savedSearch.filters.push(subsidiaryFilter);
         }

         log.error('end date - saldo inicial', auxiliaryRecords.period.startDate);

         let endDateFilter = search.createFilter({
             name: 'enddate',
             join: 'accountingperiod',
             operator: search.Operator.BEFORE,
             values: auxiliaryRecords.period.startDate
         });
         savedSearch.filters.push(endDateFilter);

         let accountIdColumn = search.createColumn({
             name: "account",
             summary: "GROUP"
         });
         savedSearch.columns.push(accountIdColumn);

         /* if(environmentFeatures.isMultibookingEnabled){ //c
            var multibookFilter = search.createFilter({
                name: 'accountingbook',
                join: 'accountingtransaction',
                operator: search.Operator.IS,
                values: [scriptParameters.accbook]
            });
            log.debug('multibookFilter',multibookFilter);
            savedSearch.filters.push(multibookFilter);
         }


         // Inicializa el array de fragmentos
        var formulaFragments = []; */

        // Agrega los fragmentos a la lista

        //
        /*
        formulaFragments.push("CASE WHEN {custbody_ns_closing_journal}='T' AND (SUBSTR({account.number},1,1) NOT IN ('6','7','8','5')) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1");
        formulaFragments.push("WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1");
        formulaFragments.push("WHEN SUBSTR({account.number},1,1) = '5' AND TO_CHAR({trandate},'DD/MM')='31/12' THEN");
        formulaFragments.push("(CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1");
        formulaFragments.push("WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1");
        formulaFragments.push("ELSE 0 END)ELSE 0 END");
        */

         /* if(environmentFeatures.isMultibookingEnabled){ //c
            //var formulaText = "CASE WHEN ({accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ")) THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END";
            //var formulaText = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
            var formulaText = "CASE WHEN {custbody_ns_closing_journal}='T' AND ({accountingtransaction.account.id} NOT IN (" + accountSearch5678Ids.map(String).join(',') + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN ({accountingtransaction.account.id} IN (" + accountSearch5Ids.map(String).join(',') + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END" 
            log.error('formula saldo inicial', formulaText);

            //var formulaFiltroArray = construirFiltro(accountIds,1000);
             //log.debug('construirFiltrosPorId',formulaFiltroArray);
            var replaceColumn1 = search.createColumn({
                name: 'formulacurrency',
                summary: 'SUM',
                formula: "NVL({accountingtransaction.debitamount},0)"
            });
            var replaceColumn2 = search.createColumn({
                name: 'formulacurrency',
                summary: 'SUM',
                formula: "NVL({accountingtransaction.creditamount},0)"
            });
            var replaceColumn3 = search.createColumn({
                name: 'formulacurrency',
                summary: 'SUM',
                formula: "NVL({accountingtransaction.debitamount},0) - NVL({accountingtransaction.creditamount},0)"
            });
            savedSearch.columns[2] = replaceColumn1;
            savedSearch.columns[3] = replaceColumn2;
            savedSearch.columns[4] = replaceColumn3;
            log.debug('error aqui', formulaText);
            log.debug('remplaza columna', true);
        }
        else {
            //var formulaText = "CASE WHEN ({account.id}NOT IN (" + accountIds.map(String).join(',') + ")) THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END";
            //var formulaText = "CASE WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
            //"CASE WHEN {custbody_ns_closing_journal}='T' AND (SUBSTR({account.number},1,1) NOT IN ('6','7','8','5')) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 		WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN SUBSTR({account.number},1,1) = '5' AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END" 
            //var formulaText = "CASE WHEN {custbody_ns_closing_journal}='T' AND ({account.id} NOT IN (" + accountSearch5678Ids.map(String).join(',') + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN ({account.id} IN (" + accountSearch5Ids.map(String).join(',') + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END" 
            var FormulaSI = "CASE WHEN {custbody_ns_closing_journal}='T' AND ({account.id} NOT IN (" + accountSearch5678Ids.map(String) + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN ({account.id} IN (" + accountSearch5Ids.map(String) + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END" 
           } */
        // Añadir el filtroFinal al objeto de búsqueda
       /*  savedSearch.filters.push(search.createFilter({
            name: 'formulaText',
            formula: formulaText,
            operator: 'equalto',
            values: '1'
        })); */

        //log.debug('formula saldo inicial', FormulaSI); //c

        // Agregar filtros individuales al objeto de búsqueda
        //for (var j = 0; j < formulaFiltroArray.length- (formulaFiltroArray.length-1); j++) {formulaFiltroArray.length; j++
        /*
        for (var j = 0; j < formulaFiltroArray.length; j++ ) {
            formulaText=formulaFiltroArray[j];
            log.debug('filtro search1 nro ' + j, formulaFiltroArray[j]);
            savedSearch.filters.push(search.createFilter({
                name: 'formulanumeric',
                formula: formulaText,
                operator: 'equalto',
                values: '1'
            }));
        }*/

       /*  savedSearch.filters.push(search.createFilter({ //c
            name: 'formulanumeric',
            formula: FormulaSI,
            //operator: 'is',
            operator: 'notequalto',
            values: 1
        })); */

       //NUEVO
       /*savedSearch.filters.push(search.createFilter({
            name: 'formulanumeric',
            formula: "CASE WHEN {custbody_ns_closing_journal}='T' AND ({account.id} NOT IN (2300,2299,2298,2296,2297,2304,2302,2303,2305,2301,2306,2312,2311,2313,2316,2317,2318,2315,2319,2314,2323,2322,2321,2320,2307,2310,2309,2308,2351,2350,2352,2349,2348,2356,2355,2357,2354,2353,2346,2345,2347,2344,2343,2341,2340,2342,2339,2338,2337,2336,2333,2335,2334,2330,2332,2329,2331,2326,2325,2327,2324,2328,2604,2605,2603,2602,2598,2601,2599,2600,2573,2572,2571,2570,2575,2574,2569,2568,2577,2576,2591,2589,2588,2590,2587,2586,2583,2582,2581,2580,2585,2584,2579,2578,2597,2596,2595,2594,2593,2592,2380,2390,2392,2391,2379,2381,2378,2949,2950,2377,2373,2375,2374,2372,2376,2389,2387,2388,2383,2382,2384,2386,2385,2414,2416,2417,2415,2413,2399,2401,2404,2400,2403,2402,2406,2405,2409,2412,2410,2411,2408,2429,2430,2407,2426,2425,2427,2420,2424,2418,2419,2422,2423,2421,2428,2397,58,2396,2395,2398,2393,2394,2487,2488,2474,2476,2475,2473,2486,2480,2482,2484,2483,2485,2481,2478,2479,2495,2494,2492,2493,2490,2489,2491,2477,2436,2432,2434,2431,2433,2437,2435,2440,2441,2439,2442,2443,2438,2444,2445,2446,2956,2452,2455,2453,2454,2451,2457,2460,2458,2459,2456,2462,2450,2463,2464,2448,2447,2461,2449,2472,2471,2470,2468,2469,2467,2465,2466,2534,2522,2525,2526,2527,2523,2524,2528,2531,2532,2533,2529,2530,2500,2502,2503,2501,2499,2520,2521,2516,2517,2518,2519,2504,2506,2508,2509,2505,2507,2510,2512,2514,2515,2511,2513,2498,2496,2497,2556,2557,2543,2545,2547,2548,2544,2546,2549,2552,2553,2554,2550,2555,2551,2542,2567,2564,2563,2561,2560,2566,2565,2559,2558,2562,2541,2540,2536,2535,2539,2538,2537,2371,2370,2367,2369,2368,2364,2366,2363,2365,2360,2359,2361,2358,2362,2742,2743,2744,2692,2691,2690,2689,2725,2724,2835,2721,2722,2720,2718,2719,2734,2735,2732,2737,2736,2738,2726,2733,2741,2740,2739,2728,2727,2731,2730,2729,2697,2699,2700,2698,2696,2694,2706,2709,2707,2708,2705,2704,2716,2717,2715,2714,2713,2711,2712,2710,2701,2702,2703,2695,2693,2681,2682,2687,2688,2684,2685,2686,2683,2673,2675,2677,2674,2676,2679,2680,2678,2672,2670,2669,2671,2667,2668,2665,2663,2664,2666,2660,2658,2657,2659,2656,2662,2661,2641,2639,2638,2640,2637,2636,2634,2633,2635,2632,2651,2649,2648,2650,2647,2646,2644,2643,2645,2642,2655,2654,2653,2652,2615,2614,2611,2610,2609,2608,2613,2612,2607,2606,2631,2630,2625,2624,2621,2620,2619,2618,2623,2622,2617,2616,2629,2628,2627,2626,2750,2755,2756,2745,2753,2754,2748,2746,2747,2752,2751,3118,2749)) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN ({account.id} IN (2300,2299,2298,2296,2297,2304,2302,2303,2305,2301,2306,2312,2311,2313,2316,2317,2318,2315,2319,2314,2323,2322,2321,2320,2307,2310,2309,2308)) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END",
            operator: 'equalto',
            values: 1
        }));*/

         let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

         pagedData.pageRanges.forEach(function (pageRange) {
             page = pagedData.fetch({
                 index: pageRange.index
             });
             page.data.forEach(function (result) {
                 let columns = result.columns;
                 let accountNumber = result.getValue(columns[0]);
                 let accountDescription = result.getValue(columns[1]);
                 let debitAmount = result.getValue(columns[2]);
                 let creditAmount = result.getValue(columns[3]);
                 let balanceAmount = result.getValue(columns[4]);
                 let accountType = result.getValue(columns[5]);
                 let accountId = result.getValue(columns[6]);
                 if (debitAmount-creditAmount>0)
                 {
                    debitAmount=Math.abs(debitAmount-creditAmount);
                    creditAmount=0;
                 }
                 else
                 {
                    creditAmount=Math.abs(debitAmount-creditAmount);
                    debitAmount=0;
                 }

                 accountTrialBalanceJson[accountId] = {
                     accountNumber,
                     accountDescription,
                     initialBalance: {
                         debitAmount,
                         creditAmount,
                     },
                     movements: {
                         debitAmount: 0,
                         creditAmount: 0
                     },
                     balanceAmount,
                     accountType
                 };
                 log.debug('accountTrialBalanceJson', accountTrialBalanceJson);
             })
         
         })
         return accountTrialBalanceJson;
     }

     const getAccountMovements = (scriptParameters, environmentFeatures, accountTrialBalanceJson, accountSearch678Ids) => {

        log.error('getAccountMovements', 'inicio');
         var savedSearch = search.load({ id: 'customsearch_ns_pe_trial_balance_ple' });
         

         if (environmentFeatures.hasSubsidiaries) {
             let subsidiaryFilter = search.createFilter({
                 name: "subsidiary",
                 operator: search.Operator.ANYOF,
                 values: scriptParameters.subsidiaryId
             });
             savedSearch.filters.push(subsidiaryFilter);
         }

         let period = search.createFilter({
             name: 'postingperiod',
             operator: search.Operator.ONORBEFORE,
             values: scriptParameters.periodId
         });
         savedSearch.filters.push(period);

         let accountIdColumn = search.createColumn({
             name: "account",
             summary: "GROUP"
         });
         savedSearch.columns.push(accountIdColumn);

         /* if(environmentFeatures.isMultibookingEnabled){ //c
            var multibookFilter = search.createFilter({
                name: 'accountingbook',
                join: 'accountingtransaction',
                operator: search.Operator.IS,
                values: [scriptParameters.accbook]
            });
            savedSearch.filters.push(multibookFilter);
            log.debug('multibookFilter',multibookFilter);
         } */

        /*  if(environmentFeatures.isMultibookingEnabled){ //c
             //var formulaText = "CASE WHEN ({accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ")) THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END";
             //var formulaText = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
             //CASE WHEN {custbody_ns_closing_journal}='T' AND (SUBSTR({account.number},1,1) NOT IN ('6','7','8')) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 	ELSE 0 END 
             var formulaTextMov="CASE WHEN {custbody_ns_closing_journal}='T' AND ({accountingtransaction.account.id} NOT IN (" + accountSearch678Ids.map(String).join(',') + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 ELSE 0 END"
             //var formulaText="CASE WHEN {custbody_ns_closing_journal}='T' AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 ELSE 0 END"
             
             //log.debug('formula', formulaText);
            //  var formulaText = '';
            //  log.debug('formulaa', formulaText);
            //  var formulaFiltroArray = construirFiltro(accountIds,1000);
            //  log.debug('construirFiltrosPorId',formulaFiltroArray);
             var replaceColumn1 = search.createColumn({
                 name: 'formulacurrency',
                 summary: 'SUM',
                 formula: "NVL({accountingtransaction.debitamount},0)"
             });
             var replaceColumn2 = search.createColumn({
                 name: 'formulacurrency',
                 summary: 'SUM',
                 formula: "NVL({accountingtransaction.creditamount},0)"
             });
             var replaceColumn3 = search.createColumn({
                 name: 'formulacurrency',
                 summary: 'SUM',
                 formula: "NVL({accountingtransaction.debitamount},0) - NVL({accountingtransaction.creditamount},0)"
             });
             savedSearch.columns[1] = replaceColumn1;
             savedSearch.columns[2] = replaceColumn2;
             savedSearch.columns[3] = replaceColumn3;
             log.debug('error aqui', formulaText);
             //log.debug('error formula',formula);
             log.debug('remplaza columna', true);
             //log.error('savedSearch', savedSearch);
         }else {
             //var formulaText = "CASE WHEN ({account.id}NOT IN (" + accountIds.map(String).join(',') + ")) THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") AND TO_CHAR({trandate},'DD/MM')='31/12' THEN (CASE WHEN {custbody_ns_closing_journal}='T' AND {custbody_ns_opening_journal}='F' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND {custbody_ns_closing_journal}='F' THEN 1 ELSE 0 END)ELSE 0 END";
             //var formulaText = "CASE WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
             var formulaTextMov="CASE WHEN {custbody_ns_closing_journal}='T' AND ({account.id} NOT IN (" +  accountSearch678Ids.map(String).join(',') + ")) AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 1 WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 1 ELSE 0 END"
         }

         log.error('getAccountMovements - formulatext', formulaTextMov);

        savedSearch.filters.push(search.createFilter({
            name: 'formulanumeric',
            formula: formulaTextMov,
            //operator: 'notequalto',
            operator: 'notequalto',
            values: 1
        })); */
         
         //for (var i = 0; i < formulaFiltroArray.length; i++) { //formulaFiltroArray.length; j++) {
        /* for (var j = 0; j < formulaFiltroArray.length; j++) { 
                formulaText=formulaFiltroArray[j];
                log.debug('filtro search2 nro ' + j, formulaFiltroArray[j]);
            var formulaFilter = search.createFilter({
                name: 'formulanumeric',
                formula: formulaText,
                operator: 'equalto',
                values: '1'
            });
            savedSearch.filters.push(formulaFilter); 
            log.debug('formulaFiltroArray',formulaFiltroArray[j]);
         };  */

         let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

         log.error('getAccountMovements - pagedData', pagedData);

         pagedData.pageRanges.forEach(function (pageRange) {
             page = pagedData.fetch({
                 index: pageRange.index
             });
             page.data.forEach(function (result) {
                 let columns = result.columns;
                 let accountNumber = result.getValue(columns[0]);
                 let debitAmount = result.getValue(columns[1]);
                 let creditAmount = result.getValue(columns[2]);
                 let balanceAmount = result.getValue(columns[3]);
                 let accountType = result.getValue(columns[4]);
                 let accountDescription = result.getValue(columns[5]);
                 let accountId = result.getValue(columns[6]);

                 if (accountTrialBalanceJson[accountId] !== undefined) {
                     accountTrialBalanceJson[accountId].movements = {
                         debitAmount,
                         creditAmount
                     }
                 } else {
                     accountTrialBalanceJson[accountId] = {
                         accountNumber,
                         accountDescription,
                         initialBalance: {
                             debitAmount: 0,
                             creditAmount: 0,
                         },
                         movements: {
                             debitAmount,
                             creditAmount
                         },
                         balanceAmount,
                         accountType
                     };
                 }
             });
         })
     }

    function construirFiltro(idArray, maxFilterSize) {
        var maxSize = maxFilterSize;
        var segmentos = [];
    
        for (var i = 0; i < idArray.length; i += maxSize) {
            var segmento = idArray.slice(i, i + maxSize);
            var filtroSegmento = "CASE WHEN {accountingtransaction.account.id} IN (" + segmento.join(',') + ") THEN 1 ELSE 0 END";
            //var filtroSegmento = "CASE WHEN {accountingtransaction.account.id} IN ['" + segmento.join("','") + "'] THEN 1 ELSE 0 END";
            segmentos.push(filtroSegmento);
        }
    
        log.debug('segmentos', segmentos);
        return segmentos;
    }

     function construirFiltrosPorId(idArray, maxFilterSize) {
        var filtros = [];
        var filtroActual = [];
        var prefix="CASE WHEN {accountingtransaction.account.id} IN (";
        var sufix=") THEN 1 ELSE 0 END";
        var idFiltro='';
        var idFiltroString='';

        idArray.forEach(function (id) {
            //var idFiltro = ['accountingtransaction.account.id', 'is', id];
            //var idFiltro = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
            if (idFiltroString=='')
                idFiltroString = id;
            else
                idFiltroString += ', ' + id;

            // Verificar si el filtro actual excede el tamaño máximo permitido
            if (idFiltroString.length + 1 + prefix.length + sufix.length + 1 > maxFilterSize) { // +1 para tener en cuenta la coma entre elementos de array
                // Agregar el filtro actual al array de filtros
                idFiltro=prefix+idFiltroString+sufix;
                filtros.push(filtroActual);
                idFiltroString=null;
                // Iniciar un nuevo filtro actual
                filtroActual = [idFiltro];
            } else {
                // Agregar el filtro actual al filtro actual
                
                //filtroActual.push(idFiltro);
            }
        });
    
        // Agregar el último filtro actual al array de filtros
        if (filtroActual.length > 0) {
            filtros.push(filtroActual);
        }

        log.debug('filtros array', filtros);
    
        return filtros;
    }

     const getFileContent = (auxiliaryRecords, scriptParameters, accountTrialBalanceJson) => {
         let fileContent = "";
         fileContent+=getHeader(scriptParameters.format);

         var assetAccountsId = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38];
         var liabilityAccountsId = [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 19, 29, 39];

         var profitAccountsId = [70, 71, 72, 73, 75, 76, 77, 78, 61];
         var lostAccountsId = [60, 62, 63, 64, 65, 66, 67, 68, 69, 74, 88, 85];

       let accountArray = Object.values(accountTrialBalanceJson);
         accountArray.sort((a, b) => a.accountNumber - b.accountNumber);
         log.error('accountArray.sort', accountArray);
         let accountTrialBalanceJsonSorted = JSON.stringify(accountArray);
         log.error('accountTrialBalanceJsonSorted', accountTrialBalanceJsonSorted);

         // Parsear el JSON
         const accountObject = JSON.parse(accountTrialBalanceJsonSorted);
        // Iterar sobre las propiedades del objeto
        for (const key in accountObject) {
            if (Object.hasOwnProperty.call(accountObject, key)) {
                const account = accountObject[key];

                // Acceder a las propiedades del objeto y realizar acciones según sea necesario
                let accountNumber = account.accountNumber;
                let accountDescription = account.accountDescription;
                let ledgerDebitAmount = roundTwoDecimal(Number(account.initialBalance.debitAmount) + Number(account.movements.debitAmount));
                let ledgerCreditAmount = roundTwoDecimal(Number(account.initialBalance.creditAmount) + Number(account.movements.creditAmount));
                let ledgerAmount = roundTwoDecimal(ledgerDebitAmount - ledgerCreditAmount);
                let endingBalanceDebitAmount = ledgerAmount > 0 ? ledgerAmount : 0;
                let endingBalanceCreditAmount = ledgerAmount < 0 ? Math.abs(ledgerAmount) : 0;

                let parentAccount = Number(account.accountNumber.substring(0, 2));
                let assetValue = 0, liabilityValue = 0;
                if (assetAccountsId.indexOf(parentAccount) != -1) {
                    if (ledgerAmount > 0) assetValue = ledgerAmount;
                    else liabilityValue = Math.abs(ledgerAmount);
                }
                if (liabilityAccountsId.indexOf(parentAccount) != -1) {
                    if (ledgerAmount < 0) liabilityValue = Math.abs(ledgerAmount);
                    else assetValue = ledgerAmount;
                }

                let profitValue = 0, lostValue = 0;
                if (profitAccountsId.indexOf(parentAccount) != -1) {
                    if (ledgerAmount > 0) profitValue = ledgerAmount;
                    else lostValue = Math.abs(ledgerAmount);
                }
                if (lostAccountsId.indexOf(parentAccount) != -1) {
                    if (ledgerAmount < 0) lostValue = Math.abs(ledgerAmount);
                    else profitValue = ledgerAmount;
                }
                if (ledgerDebitAmount!="0" || ledgerCreditAmount!="0")
                //fileContent += `${auxiliaryRecords.period.periodYear}1231|${account.accountNumber}|${Number(formatearMontos(account.initialBalance.debitAmount))}|${Number(account.initialBalance.creditAmount)}|${Number(account.movements.debitAmount)}|${Number(account.movements.creditAmount)}|${ledgerDebitAmount}|${ledgerCreditAmount}|${endingBalanceDebitAmount}|${endingBalanceCreditAmount}|0|0|${assetValue}|${liabilityValue}|${profitValue}|${lostValue}|0|0|1|\n`;
                //log.error('format',scriptParameters.format);
                if (scriptParameters.format=='TXT')
                    fileContent += `${auxiliaryRecords.period.periodYear}1231|${account.accountNumber}|${formatearMontos(account.initialBalance.debitAmount)}|${formatearMontos(account.initialBalance.creditAmount)}|${formatearMontos(account.movements.debitAmount)}|${formatearMontos(account.movements.creditAmount)}|${formatearMontos(ledgerDebitAmount)}|${formatearMontos(ledgerCreditAmount)}|${formatearMontos(endingBalanceDebitAmount)}|${formatearMontos(endingBalanceCreditAmount)}|0.00|0.00|${formatearMontos(assetValue)}|${formatearMontos(liabilityValue)}|${formatearMontos(profitValue)}|${formatearMontos(lostValue)}|0.00|0.00|1|\n`;
                else
                    fileContent += `${auxiliaryRecords.period.periodYear}1231,${account.accountNumber},${formatearMontos(account.initialBalance.debitAmount)},${formatearMontos(account.initialBalance.creditAmount)},${formatearMontos(account.movements.debitAmount)},${formatearMontos(account.movements.creditAmount)},${formatearMontos(ledgerDebitAmount)},${formatearMontos(ledgerCreditAmount)},${formatearMontos(endingBalanceDebitAmount)},${formatearMontos(endingBalanceCreditAmount)},0.00,0.00,${formatearMontos(assetValue)},${formatearMontos(liabilityValue)},${formatearMontos(profitValue)},${formatearMontos(lostValue)},0.00,0.00,1\n`;
        
                        }
            }
/*
         for (let accountId in accountTrialBalanceJson) {
             let account = accountTrialBalanceJson[accountId];
             let ledgerDebitAmount = roundTwoDecimal(Number(account.initialBalance.debitAmount) + Number(account.movements.debitAmount));
             let ledgerCreditAmount = roundTwoDecimal(Number(account.initialBalance.creditAmount) + Number(account.movements.creditAmount));
             let ledgerAmount = roundTwoDecimal(ledgerDebitAmount - ledgerCreditAmount);
             let endingBalanceDebitAmount = ledgerAmount > 0 ? ledgerAmount : 0;
             let endingBalanceCreditAmount = ledgerAmount < 0 ? Math.abs(ledgerAmount) : 0;

             let parentAccount = Number(account.accountNumber.substring(0, 2));
             let assetValue = 0, liabilityValue = 0;
             if (assetAccountsId.indexOf(parentAccount) != -1) {
                 if (ledgerAmount > 0) assetValue = ledgerAmount;
                 else liabilityValue = Math.abs(ledgerAmount);
             }
             if (liabilityAccountsId.indexOf(parentAccount) != -1) {
                 if (ledgerAmount < 0) liabilityValue = Math.abs(ledgerAmount);
                 else assetValue = ledgerAmount;
             }

             let profitValue = 0, lostValue = 0;
             if (profitAccountsId.indexOf(parentAccount) != -1) {
                 if (ledgerAmount > 0) profitValue = ledgerAmount;
                 else lostValue = Math.abs(ledgerAmount);
             }
             if (lostAccountsId.indexOf(parentAccount) != -1) {
                 if (ledgerAmount < 0) lostValue = Math.abs(ledgerAmount);
                 else profitValue = ledgerAmount;
             }
             if (ledgerDebitAmount!="0" || ledgerCreditAmount!="0")
            //fileContent += `${auxiliaryRecords.period.periodYear}1231|${account.accountNumber}|${Number(formatearMontos(account.initialBalance.debitAmount))}|${Number(account.initialBalance.creditAmount)}|${Number(account.movements.debitAmount)}|${Number(account.movements.creditAmount)}|${ledgerDebitAmount}|${ledgerCreditAmount}|${endingBalanceDebitAmount}|${endingBalanceCreditAmount}|0|0|${assetValue}|${liabilityValue}|${profitValue}|${lostValue}|0|0|1|\n`;
            //log.error('format',scriptParameters.format);
            if (scriptParameters.format=='TXT')
                fileContent += `${auxiliaryRecords.period.periodYear}1231|${account.accountNumber}|${formatearMontos(account.initialBalance.debitAmount)}|${formatearMontos(account.initialBalance.creditAmount)}|${formatearMontos(account.movements.debitAmount)}|${formatearMontos(account.movements.creditAmount)}|${formatearMontos(ledgerDebitAmount)}|${formatearMontos(ledgerCreditAmount)}|${formatearMontos(endingBalanceDebitAmount)}|${formatearMontos(endingBalanceCreditAmount)}|0.00|0.00|${formatearMontos(assetValue)}|${formatearMontos(liabilityValue)}|${formatearMontos(profitValue)}|${formatearMontos(lostValue)}|0.00|0.00|1|\n`;
            else
                fileContent += `${auxiliaryRecords.period.periodYear}1231,${account.accountNumber},${formatearMontos(account.initialBalance.debitAmount)},${formatearMontos(account.initialBalance.creditAmount)},${formatearMontos(account.movements.debitAmount)},${formatearMontos(account.movements.creditAmount)},${formatearMontos(ledgerDebitAmount)},${formatearMontos(ledgerCreditAmount)},${formatearMontos(endingBalanceDebitAmount)},${formatearMontos(endingBalanceCreditAmount)},0.00,0.00,${formatearMontos(assetValue)},${formatearMontos(liabilityValue)},${formatearMontos(profitValue)},${formatearMontos(lostValue)},0.00,0.00,1\n`;
             
         }
         */

         return fileContent;
     }

     function formatearMontos(input)
     { 
        // Convertir la cadena a un número
    const numericValue = parseFloat(input);

    // Verificar si es un número válido
    if (isNaN(numericValue)) {
        return 'Invalid input';
    }

    // Formatear a dos decimales
    const formattedValue = numericValue.toFixed(2);

    return formattedValue;

     }

     const getHeader = (documentFormat) => {
        if(documentFormat != "CSV") return "";
        //return "Periodo,	Código de la cuenta contable utilizado en el Balance de Comprobación que se presenta en la declaración pago anual del impuesto a la renta tercera categoría, Saldos iniciales Debe,	Saldos iniciales Haber, Movimientos del ejercicio o periodo - Debe,	Movimientos del ejercicio o periodo - Haber, Sumas del Mayor - Debe, Sumas del Mayor - haber, Saldos al 31 de Diciembre - Deudor	Saldos al 31 de Diciembre - Acreedor	Transferencias y Cancelaciones - Debe	Transferencias y Cancelaciones - Haber	Cuentas de Balance - Activo	Cuentas de Balance - Pasivo	Resultado por Naturaleza - Pérdidas	Resultado por Naturaleza - Ganancias	Adiciones	Deducciones	Indica el estado de la operación";
       return "Periodo,Codigo de la cuenta contable,Saldos iniciales Debe,Saldos iniciales Haber,Movimientos Debe,Movimientos Haber,Sumas del Mayor - Debe,Sumas del Mayor - haber,Saldos al 31 de Diciembre - Deudor,Saldos al 31 de Diciembre - Acreedor,Transferencias y Cancelaciones - Debe,Transferencias y Cancelaciones - Haber,Cuentas de Balance - Activo,Cuentas de Balance - Pasivo,Resultado por Naturaleza - Perdidas,Resultado por Naturaleza - Ganancias,Adiciones,Deducciones,Indica el estado de la operacion\n"
     }

     const saveFile = (scriptParameters, environmentFeatures, auxiliaryRecords, fileContent) => {
         let fileName = getFileName(auxiliaryRecords, fileContent.length);
         fileName = scriptParameters.format == "CSV" ? `${fileName}.csv` : `${fileName}.txt`;
         let fileType = scriptParameters.format == "CSV" ? file.Type.CSV : file.Type.PLAINTEXT;
         let createdFile = createFile(fileName, fileType, fileContent, file.Encoding.UTF8, scriptParameters.folderId)
         let fileId = createdFile.save();
         let loadedFile = file.load({ id: fileId });
         log.error("saveFile", fileName);
         updateLogRecord(loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords);
     }

     const updateLogRecord = (loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords) => {
         let values = {}
         if (environmentFeatures.hasSubsidiaries) {
             values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId
         }
         values.custrecord_ns_report_log = fileName;
         values.custrecord_ns_status_log = 'Generated';
         values.custrecord_ns_book_log = 'Libro de Inv. y Bal - Balance de Comprobación';
         if(SHOW_MULTIBOOKNAME){
             values.custrecord_ns_book_log += ' - ' + auxiliaryRecords.multibookname
         }
         values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;
         return record.submitFields({
             type: "customrecord_ns_custrec_gen_logs",
             id: scriptParameters.logRecordId,
             values
         });
     }

     const getFileName = (auxiliaryRecords,fileNumber, auxiliaryFileContentSize) => {
         let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
         return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231031700011${withData}11_${fileNumber}`;
     }

     const createFile = (name, fileType, contents, encoding, folder) => {
        //log.error("name", name);
        //log.error("fileType", fileType);
        //log.error("contents", contents);
        //log.error("encoding", encoding);
        //log.error("folder", folder);
        return file.create({
             name,
             fileType,
             contents,
             encoding,
             folder
        });
     }

     const roundTwoDecimal = (value) => {
         return Math.round(Number(value) * 100) / 100;
     }

     return {
         execute
     }
 }
)