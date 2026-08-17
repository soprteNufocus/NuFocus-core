/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */

define(['N/search', 'N/record', 'N/runtime', 'N/log', 'N/file', "N/config", "N/format", "N/task"],
    function (search, record, runtime, log, file, config, format, task) {
        let currentScript = runtime.getCurrentScript();
        const MAX_FILE_SIZE = 9400000;
        const MAX_REMAINING_USAGE = 300;
        const MAX_PAGINATION_SIZE = 1000;
        const SHOW_MULTIBOOKNAME = true;

        const execute = (context) => {
            try {
                let environmentFeatures = getEnviromentFeatures();
                let scriptParameters = getScriptParameters(environmentFeatures);
                log.error("scriptParameters", scriptParameters);
                var auxiliaryRecords = getAuxiliaryRecords(environmentFeatures, scriptParameters);
                var accounts = ['12', '13'];
                var accountIds = findAccountsByMultipleAccounts(accounts, scriptParameters.subsidiaryId, scriptParameters.context);
                log.error("getAuxiliaryRecords", auxiliaryRecords);
                log.debug('accountIds', accountIds);
                if (!scriptParameters.logRecordId) scriptParameters.logRecordId = createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
                getTransactionDatav3(scriptParameters, environmentFeatures, auxiliaryRecords, accountIds);
            } catch (error) {
                log.error("error", error);
            }
        }

        const getScriptParameters = (environmentFeatures) => {
            let scriptParameters = {};
            scriptParameters.subsidiaryId = currentScript.getParameter("custscript_ns_ple_12_ap_subsidiary_2");
            scriptParameters.periodId = currentScript.getParameter("custscript_ns_ple_12_ap_period_sc_2");
            scriptParameters.format = currentScript.getParameter("custscript_ns_ple_12_ap_format_2");
            // scriptParameters.accbook = currentScript.getParameter("	custscript_ns_ple_12_acc_ap_book");
            scriptParameters.auxiliaryFileNumber = Number(currentScript.getParameter("custscript_ns_ple_12_ap_auxfilenu_2"));
            scriptParameters.auxiliaryInternalId = currentScript.getParameter("custscript_ns_ple_12_ap_auxintid_2");
            scriptParameters.logRecordId = currentScript.getParameter("custscript_ns_ple_12_logid_ap_sch_2");
            scriptParameters.folderId = currentScript.getParameter("custscript_ns_filecabinet_id");
            //scriptParameters.context=currentScript.getParameter("custscript_ns_ple_14_context");
            log.error("scriptParameters", scriptParameters);
            return scriptParameters;
        }

        const getEnviromentFeatures = () => {
            let features = {};
            features.hasSubsidiaries = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            features.hasSuiteTax = runtime.isFeatureInEffect({
                feature: "TAX_OVERHAULING"
            });

            features.isMultibookingEnabled = runtime.isFeatureInEffect({
                feature: "MULTIBOOK"
            });
            return features;
        }

        const getAuxiliaryRecords = (environmentFeatures, scriptParameters) => {
            let auxiliaryFields = {};

            auxiliaryFields.subsidiary = getSubsidiaryRecord(environmentFeatures.hasSubsidiaries, environmentFeatures.hasSuiteTax, scriptParameters.subsidiaryId);

            auxiliaryFields.period = getPeriodRecord(scriptParameters.periodId);
            if (scriptParameters.accbook != '' && scriptParameters.accbook != null){
              auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
            } else {
              auxiliaryFields.multibookname = '';
            }
            return auxiliaryFields;
        }

        const getMultibookName = (InternalId) =>{
            // accountSearch.run().each(function(result){
            //     var accountId = result.getValue('internalid');
            //     accountsIds.push(accountId);
            //     return true
            // });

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
            
            log.debug('bookName2', bookName)
            // log.debug('searchResults', searchResults)
            return bookName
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
                periodYear: "",
                periodIdForLog: ""
            };
            try {
                var periodSearch = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: periodId,
                    columns: ['startdate']
                });
                let startDate = format.parse({
                    value: periodSearch.startdate,
                    type: format.Type.DATE
                });
                var periodYear = startDate.getFullYear();
                var periodEndDate = new Date(periodYear, 11, 31);
                periodRecord.periodYear = periodYear;
                periodRecord.endDate = format.format({
                    value: periodEndDate,
                    type: format.Type.DATE
                });
                periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
            } catch (error) {
                log.error("An error was found in [getPeriodRecord]", error);
            }
            return periodRecord;
        }

        let getFileIdArray = (fileIdArray) => {
            let fileContentArray = [];
            for (let i = 0; i < fileIdArray.length; i++) {
                try
                {
                    if (!fileIdArray[i]) continue;
                    let loadedFile = file.load({
                        id: fileIdArray[i]
                    });
                    //log.error('getFileIdArray', fileIdArray[i]);
                    fileContentArray.push(loadedFile.getContents());
                }
                catch(error)
                {
                    log.error('error getFileIdArray: ' + i, error);
                }
            }
            return fileContentArray;
        }

        let getFileIdString = (fileId) => {
            var fileContentString='';
                    let loadedFile = file.load({
                        id: fileId
                    });
                    // Agregar el contenido del archivo al string
                    fileContentString += loadedFile.getContents() + '\n';
            
            
            return fileContentString;
        };

        const getTransactionData = (scriptParameters, environmentFeatures, auxiliaryRecords, accountIds) => {
            

            //OBTENER EL ULTIMO ARCHIVO DEL PROCESO ANTERIOR (SEARCH 1)
            var lastFileId=scriptParameters.auxiliaryInternalId;
            log.error('lastFileId', lastFileId);
            //let fileIdArraySplit = lastFileId.split("|");

            //SE OBTIENE EL CONTENIDO DEL ARCHIVO (fileContentString)
            let fileContentString = getFileIdString(lastFileId);
            log.debug('fileContentString', fileContentString);

            //SE CARGA EL SEARCH DEL DETALLE DE DOCUMENTOS (APLICACIONES)

            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_12_13_ar" });
            //log.error('searchResult',savedSearch);

            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

            let endDateFilter = search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            //createddate
            log.debug('auxiliaryRecords.period.endDate', auxiliaryRecords.period.endDate)

            savedSearch.filters.push(endDateFilter);

            //inicio del nuevo cambio

            let pagedData1 = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            let previousInternalId = "";
            let sumatoriaMontoxCobrar = 0;
            var jsonGeneral=[];
            var json={};
            
            log.debug('pagedData1.length', pagedData1.length);
            log.debug('pagedData1.pageRanges.length', pagedData1.pageRanges.length);
            
            for (let i = 0; i < pagedData1.pageRanges.length; i++) {

                // if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    let page1 = pagedData1.fetch({
                        index: pagedData1.pageRanges[i].index
                    });

                    for (let j = 0; j < page1.data.length; j++) {
                        let result = page1.data[j];
                        //log.error('resultados aqui',result);
                        let currentInternalId = result.getValue(result.columns[1]);
                        //agregar todos los campos del search
                        json[currentInternalId] = {};

                        json[currentInternalId].cuo = result.getValue(result.columns[0]);
                        json[currentInternalId].documentType = result.getValue(result.columns[1]);
                        json[currentInternalId].documentNumber = result.getValue(result.columns[2]);
                        json[currentInternalId].businessName = result.getValue(result.columns[3]);
                        json[currentInternalId].fechaEmision = result.getValue(result.columns[4]);
                        json[currentInternalId].montoxCobrar = result.getValue(result.columns[5]);
                        json[currentInternalId].estado = result.getValue(result.columns[6]);
                        json[currentInternalId].idLinea = result.getValue(result.columns[7]);
                        json[currentInternalId].estado1 = result.getValue(result.columns[8]);
                        json[currentInternalId].numero = result.getValue(result.columns[9]);
                        json[currentInternalId].appliedAmount = result.getValue(result.columns[10]);
                        json[currentInternalId].aplicadoTransaccion = result.getValue(result.columns[11]);
                        json[currentInternalId].periodo = result.getValue(result.columns[12]);
                        json[currentInternalId].applyingAmount = result.getValue(result.columns[13]);
                        json[currentInternalId].applyingTransaction = result.getValue(result.columns[14]);
                        json[currentInternalId].periodo1 = result.getValue(result.columns[15]);
                        json[currentInternalId].periodo2 = result.getValue(result.columns[16]);
                        json[currentInternalId].tipo = result.getValue(result.columns[17]);
                        json[currentInternalId].numDocumento = result.getValue(result.columns[18]);
                        json[currentInternalId].nombre = result.getValue(result.colu4mns[19]);
                        json[currentInternalId].nota = result.getValue(result.columns[20]);
                        json[currentInternalId].idUnico = result.getValue(result.c4olumns[21]);
                        json[currentInternalId].period = result.getValue(result.columns[22]);

                        json[currentInternalId].duplicado = '0';

                        
                        let yearFechaEmision = new Date(result.getValue(result.columns[4])).getFullYear();
                        let yearPeriodYear = auxiliaryRecords.period.periodYear;

                        if (yearFechaEmision >= yearPeriodYear) {
                            json[currentInternalId].montoAplicar = result.getValue(result.columns[5]) == '.00' ? '0.00' : result.getValue(result.columns[5]);
                        } else {
                            json[currentInternalId].montoAplicar = '0.00';
                        }

                        if (result.getValue(result.columns[11]) >= auxiliaryRecords.period.periodYear) {
                            // Colocar appliedAmount
                            json[currentInternalId].appliedAmount = result.getValue(result.columns[10]);
            
                            // Colocar applyingTransaction
                            json[currentInternalId].applyingTransaction = result.getValue(result.columns[14]);
            
                            // Sumar appliedAmount y applyingAmount
                            let sum = parseFloat(result.getValue(result.columns[10])) + parseFloat(result.getValue(result.columns[13]));
            
                            
                            if (currentInternalId !== previousInternalId) {
                                // Si el idUnico cambia, reiniciar la sumatoria
                                sumatoriaMontoxCobrar = parseFloat(result.getValue(result.columns[8]) || 0);
                            } else {
                                sumatoriaMontoxCobrar += parseFloat(result.getValue(result.columns[8]) || 0);
                            }

                            json[currentInternalId].sumatoriaMontoxCobrar = sumatoriaMontoxCobrar;
            
                            // Actualizar previousIdUnico
                            previousIdUnico = result.getValue(result.columns[21]);
                        }

                        // Calcular el campo "neto"
                        for (currentInternalId in json) {
                            if (sumatoriaMontoxCobrar === 0) {
                                json[currentInternalId].neto = json[currentInternalId].montoxCobrar;
                            } else {
                                let montoAplicar = parseFloat(json[currentInternalId].montoAplicar);
                                let montoxCobrar = parseFloat(json[currentInternalId].montoxCobrar);
                                
                                if (montoAplicar > 0) {
                                    json[currentInternalId].neto = Math.abs(montoxCobrar - montoAplicar);
                                } else if (montoAplicar < 0) {
                                    json[currentInternalId].neto = Math.abs(montoxCobrar - montoAplicar) * -1;
                                }
                            }
                        }

                        if (json[currentInternalId].idUnico === previousInternalId) {
                            json[currentInternalId].duplicado = '1';
                        }

                        previousInternalId = json[currentInternalId].idUnico;

                    }
                    if (!jsonGeneral)
                        jsonGeneral=json;
                    else
                        jsonGeneral.push(json);   
                
            }
            log.error('tamaño json', json.length);
            log.error('tamaño jsonGeneral', jsonGeneral.length);    

            // Paso 2: Ordenar el array de objetos por el campo idUnico
            // Convertir el objeto en un array de objetos
            let jsonArray = Object.values(json);

            log.debug('jsonArray', jsonArray.length);

            // Ordenar el array por la propiedad 'idUnico'
            jsonArray.sort((a, b) => (a.idUnico > b.idUnico) ? 1 : -1);

            log.debug('fin ordenamiento', jsonArray.length);

            // Paso 3: Eliminar elementos duplicados basados en el campo idUnico
           let uniqueJsonArray = jsonArray.filter((obj, index, self) =>
            index === self.findIndex((t) => (
                t.idUnico === obj.idUnico
            ))
            );

            uniqueJsonArray=jsonArray;

            log.debug('fin eliminacion duplicados', uniqueJsonArray.length);
            log.error('jsonArraay', jsonArray);

            
            // Paso 4: Convertir el array resultante de nuevo a un objeto JSON
            let sortedUniqueJson = {};
            uniqueJsonArray.forEach(obj => {
                sortedUniqueJson[obj.id] = {
                    cuo: obj.cuo,
                    documentType: obj.documentType,
                    documentNumber: obj.documentNumber,
                    businessName: obj.businessName,
                    fechaEmision: obj.fechaEmision,
                    montoxCobrar: obj.montoxCobrar,
                    estado: obj.estado,
                    idLinea: obj.idLinea,
                    estado1: obj.estado1,
                    numero: obj.numero,
                    appliedAmount: obj.appliedAmount,
                    aplicadoTransaccion: obj.aplicadoTransaccion,
                    periodo: obj.periodo,
                    applyingAmount: obj.applyingAmount,
                    applyingTransaction: obj.applyingTransaction,
                    periodo1: obj.periodo1,
                    periodo2: obj.periodo2,
                    tipo: obj.tipo,
                    numDocumento: obj.numDocumento,
                    nombre: obj.nombre,
                    nota: obj.nota,
                    idUnico: obj.idUnico,
                    period: obj.period
                };
            });

            log.error('fin ordenamiento', sortedUniqueJson.length);

            //Paso 4: Formateo PLE
            let separator = scriptParameters.format == "CSV" ? "," : "|";
            var transactionDataString ='';
            var i=0;
            
            log.error('uniqueJsonArray.length',uniqueJsonArray.length)
            for (let i = 0; i < uniqueJsonArray.length; i++) {
                let record = uniqueJsonArray[i];
                let key = i; // Puedes usar 'i' como clave si quieres mantener la numeración como clave en el nuevo objeto 'json'
                //log.error('record', record );

                //let rowInString= record.periodo + "|" + record.idUnico + "|" + record.correlativo + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.montoxCobrar + "|" + "1" + "\n";

                //transactionDataString += rowInString;
                if (parseFloat(record.montoxCobrar) !== 0) {
                    let rowInString= record.period + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.montoxCobrar + "|" + "1" + "|" + "\n";
                    transactionDataString += rowInString;
                }
            
            }

            log.error('fin de iteracion json', transactionDataString.length);
            var finalData='';
            finalData = fileContentString + transactionDataString;
            let headerString = getHeader(scriptParameters.format);
            let auxiliaryFileId = scriptParameters.auxiliaryFileId;
            //let separator = scriptParameters.format == "CSV" ? "," : "|";
            let auxiliaryFileContentSize = finalData.length;
            saveFile(`${headerString}${finalData}`, auxiliaryFileId, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const getTransactionDatav3 = (scriptParameters, environmentFeatures, auxiliaryRecords, accountIds) => {
            //OBTENER EL ULTIMO ARCHIVO DEL PROCESO ANTERIOR (SEARCH 1)
            var lastFileId=scriptParameters.auxiliaryInternalId;
            log.error('lastFileId', lastFileId);
            //let fileIdArraySplit = lastFileId.split("|");

            //SE OBTIENE EL CONTENIDO DEL ARCHIVO (fileContentString)
            // if (lastFileId)
                //SI EXISTE UN ULTIMO ARCHIVO DE PROCESO ANTERIOR SE CARGA PARA AÑADIR LOS RESULTADOS DE ESTA PROCESO
                //POR EL MOMENTO SE OMITE YA QUE EL PROCESO ANTERIO GENERA UN ARCHIVO .ZIP
            var fileContentString = ""
            if(lastFileId){
                fileContentString = getFileIdString(lastFileId);
            }
            
            //log.debug('fileContentString length', fileContentString.length);
            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_12_13_ar" });
            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

            let endDateFilter = search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            //createddate
            log.debug('auxiliaryRecords.period.endDate', auxiliaryRecords.period.endDate)

            savedSearch.filters.push(endDateFilter);

            let pagedData1 = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //pagedData1 = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE, page: pagedData1.pageRanges[pagedData1.currentIndex].page + 1 });
            let previousInternalId = "";
            let sumatoriaMontoxCobrar = 0;
            //agrupar por idunico para actualizar el movimiento acumulado
            var jsonGeneral=[];
            var json={};
            
            log.debug(' ', pagedData1.length);
            log.debug('pagedData1.pageRanges.length', pagedData1.pageRanges.length);
            var acumulaMontoAplicadoGrupo=0;
            var idMontoGrupo;
            var listcsv = []
            var multiplicador = Math.pow(10, 2);
            let tempIdUnico = '';
            let MontoTotal = 0;
            var tempList = [];
            for (let i = 0; i < pagedData1.pageRanges.length; i++) {
            // for (let i = 0; i < 1; i++) {
                log.error('pagina', i)
                let page1 = pagedData1.fetch({
                    index: pagedData1.pageRanges[i].index
                });
                log.debug('page1.data.length', page1.data.length);
                
                for (let j = 0; j < page1.data.length; j++) {
                    let result = page1.data[j];
                    let resultold = page1.data[j - 1];
                    // // log.error('columns', result.columns)
                    if(!tempIdUnico){
                        tempIdUnico = result.getValue(result.columns[21])
                    }
                    // =SI(TOTAL MONTO A APLICAT=0;MONTO LINEA;SI(MONTO LINEA>0;ABS(MONTO LINEA)-ABS(TOTAL MONTO A APLICAR);(ABS(MONTO LINEA)-ABS(TOTAL MONTO A APLICAR))*-1))
                    if(tempIdUnico != result.getValue(result.columns[21])){
                        if (tempList.length > 0 ){
                            var saldoNeto = tempList[7]
                            MontoTotal = tempList[8]
                        }else {
                            var saldoNeto = resultold.getValue(resultold.columns[5])
                        }
                        // var saldoNeto = tempList[9]
                        if(!saldoNeto || saldoNeto === 'NaN'){
                            saldoNeto = 0
                        }

                        

                        if(MontoTotal == 0){
                            var tempMontoTotalFormat = (Math.round((saldoNeto * multiplicador)) / multiplicador).toFixed(2);
                            // var tempMontoTotalFormat = (Math.round((saldoNeto * multiplicador)) / multiplicador).toFixed(2);
                        }else if (saldoNeto > 0 ){
                            var tempMontoTotalFormat = ((Math.abs(parseFloat(saldoNeto) * multiplicador) - Math.abs(parseFloat(MontoTotal) * multiplicador)) / multiplicador).toFixed(2);
                        }else if (saldoNeto < 0 ){
                            var tempMontoTotalFormat = (((Math.abs(parseFloat(saldoNeto) * multiplicador) - Math.abs(parseFloat(MontoTotal) * multiplicador)) / multiplicador) * (-1)).toFixed(2);
                        }

                        if(tempIdUnico == '21427701'){
                            log.error('j', j)
                            log.error('templis', tempList)
                        }


                        if(tempMontoTotalFormat != 0 && tempList.length > 0 ){
                            listcsv.push([
                                tempList[0],
                                tempList[1],
                                tempList[2],
                                tempList[3],
                                tempList[4],
                                tempList[5],
                                tempList[6],
                                tempMontoTotalFormat,
                                MontoTotal,
                                tempList[7],
                            ])
                            tempList = []
                        }else if (tempMontoTotalFormat != 0){
                            try{
                                listcsv.push([
                                    resultold.getValue(resultold.columns[22]),
                                    resultold.getValue(resultold.columns[21]),
                                    "M" + resultold.id,
                                    resultold.getValue(resultold.columns[1]),
                                    resultold.getValue(resultold.columns[2]),
                                    resultold.getValue(resultold.columns[4]),
                                    resultold.getValue(resultold.columns[3]),
                                    tempMontoTotalFormat,
                                    MontoTotal,
                                    resultold.getValue(resultold.columns[5]),
                                ])
                            }catch (err){
                                log.error('tempIdUnico', tempIdUnico)
                                log.error('result', result)
                                log.error(' err', j)
                                log.error('resulterror', resultold)
                            }
                            
                        }else{
                            tempList = []
                        }
                        
                        tempIdUnico = result.getValue(result.columns[21])
                        MontoTotal = 0
                        tempMontoTotalFormat = 0
                    }
                    if(tempIdUnico === result.getValue(result.columns[21])){
                        var periodo2 = result.getText(result.columns[15])
                        var periodo1 = result.getText(result.columns[12])
                        var tempMonto1 = result.getValue(result.columns[10])
                        var tempMonto2 = result.getValue(result.columns[13])
                        if(!periodo2){
                            periodo2 = result.getValue(result.columns[15])
                            
                        }
                        if(!periodo2){
                            periodo2 = result.getText(result.columns[16])
                        }
                        if (!periodo1){
                            periodo1 = result.getValue(result.columns[12])
                    
                        }
                        if(!tempMonto1 || tempMonto1 === 'NaN'){
                            tempMonto1 = 0
                        }
                        if(!tempMonto2 || tempMonto2 === 'NaN'){
                            tempMonto2 = 0
                        }
                        if(periodo1){
                            var periodo1Format = parseInt(periodo1.substring(periodo1.length-4));
                            if(periodo1Format<= parseInt(auxiliaryRecords.period.periodYear)){
                                MontoTotal = ((Math.round(parseFloat(MontoTotal) * multiplicador) + (Math.round(parseFloat(tempMonto1) * multiplicador)) ) / multiplicador).toFixed(2);
                            }
                        }
                        if(periodo2){
                            var periodo2Format = parseInt(periodo2.substring(periodo2.length-4));
                            if(periodo2Format<= parseInt(auxiliaryRecords.period.periodYear)){
                                MontoTotal = ((Math.round(parseFloat(MontoTotal) * multiplicador) + ((Math.round(parseFloat(tempMonto2) * multiplicador)) * (-1)) ) / multiplicador).toFixed(2);
                            }
                        }
                        
                    }
                    if(j == page1.data.length -1){
                        var tempId = result.id
                        var lineId = result.getValue(result.columns[7])
                        let savedSearch1 = search.load({ id: "customsearch_ns_pe_inv_bal_det_12_13_ar" });
                        if (environmentFeatures.hasSubsidiaries) {
                            let subsidiaryFilter = search.createFilter({
                                name: "subsidiary",
                                operator: search.Operator.ANYOF,
                                values: scriptParameters.subsidiaryId
                            });
                            savedSearch1.filters.push(subsidiaryFilter);
                        }

                        let endDateFilter = search.createFilter({
                            name: 'enddate',
                            join: 'accountingperiod',
                            operator: search.Operator.ONORBEFORE,
                            values: auxiliaryRecords.period.endDate
                        });
                        let internalIdFilter = search.createFilter({
                            name: 'internalid',
                            operator: search.Operator.IS,
                            values: tempId
                        })
                        //createddate
                        // log.debug('auxiliaryRecords.period.endDate', auxiliaryRecords.period.endDate)

                        savedSearch1.filters.push(endDateFilter);
                        savedSearch1.filters.push(internalIdFilter);
                        // let pagedData2 = savedSearch1.run().getRange({ start: 0, end: 1000 });
                        let pagedData2 = savedSearch1.runPaged({ pageSize: MAX_PAGINATION_SIZE });
                        log.error('pagedData2.length', pagedData2.length)
                        var montoTotalTemp = 0;
                        for (let n = 0; n < pagedData2.pageRanges.length; n++) {
                            // for (let i = 0; i < 10; i++) {
                            log.error('pagina', n)
                            let page2 = pagedData2.fetch({
                                index: pagedData2.pageRanges[n].index
                            });
                            log.debug('page2.data.length', page2.data.length);
                            for (let m = 0; m < page2.data.length; m++) {
                            // for(var m = 0; m<pagedData2.length; m++){
                                var resulttemp = page2.data[m]
                                var periodo2 = resulttemp.getText(resulttemp.columns[15])
                                var periodo1 = resulttemp.getText(resulttemp.columns[12])
                                var tempMonto1 = resulttemp.getValue(resulttemp.columns[10])
                                var tempMonto2 = resulttemp.getValue(resulttemp.columns[13])
                                var lineIdTemp = resulttemp.getValue(resulttemp.columns[7])
                                // var columns = pagedData2[m].columns
                                // var lineIdTemp = pagedData2[m].getValue(columns[7])
                                // var periodo2 = pagedData2[m].getText(columns[15])
                                // var periodo1 = pagedData2[m].getText(columns[12])
                                // var tempMonto1 = pagedData2[m].getValue(columns[10])
                                // var tempMonto2 = pagedData2[m].getValue(columns[13])
                                if(lineIdTemp == lineId){
                                    if(!periodo2){
                                        periodo2 = resulttemp.getValue(resulttemp.columns[15])
                                    }
                                    if(!periodo2){
                                        periodo2 = resulttemp.getText(resulttemp.columns[16])
                                    }
                                    if (!periodo1){
                                        periodo1 = resulttemp.getValue(resulttemp.columns[12])
                                
                                    }
                                    if(!tempMonto1 || tempMonto1 === 'NaN'){
                                        tempMonto1 = 0
                                    }
                                    if(!tempMonto2 || tempMonto2 === 'NaN'){
                                        tempMonto2 = 0
                                    }
                                    if(periodo1){
                                        var periodo1Format = parseInt(periodo1.substring(periodo1.length-4));
                                        if(periodo1Format<= parseInt(auxiliaryRecords.period.periodYear)){
                                            montoTotalTemp = ((Math.round(parseFloat(montoTotalTemp) * multiplicador) + (Math.round(parseFloat(tempMonto1) * multiplicador)) ) / multiplicador).toFixed(2);
                                        }
                                    }
                                    if(periodo2){
                                        var periodo2Format = parseInt(periodo2.substring(periodo2.length-4));
                                        if(periodo2Format<= parseInt(auxiliaryRecords.period.periodYear)){
                                            montoTotalTemp = ((Math.round(parseFloat(montoTotalTemp) * multiplicador) + ((Math.round(parseFloat(tempMonto2) * multiplicador)) * (-1)) ) / multiplicador).toFixed(2);
                                        }
                                    }

                                    // tempList = [
                                    //     pagedData2[m].getValue(columns[22]),
                                    //     pagedData2[m].getValue(columns[21]),
                                    //     "M" + pagedData2[m].id,
                                    //     pagedData2[m].getValue(columns[1]),
                                    //     pagedData2[m].getValue(columns[2]),
                                    //     pagedData2[m].getValue(columns[4]),
                                    //     pagedData2[m].getValue(columns[3]),
                                    //     pagedData2[m].getValue(columns[5]),
                                    //     montoTotalTemp,
                                    //     pagedData2[m].id
                                    // ]
                                    tempList = [
                                        resulttemp.getValue(resulttemp.columns[22]),
                                        resulttemp.getValue(resulttemp.columns[21]),
                                        "M" + resulttemp.id,
                                        resulttemp.getValue(resulttemp.columns[1]),
                                        resulttemp.getValue(resulttemp.columns[2]),
                                        resulttemp.getValue(resulttemp.columns[4]),
                                        resulttemp.getValue(resulttemp.columns[3]),
                                        resulttemp.getValue(resulttemp.columns[5]),
                                        montoTotalTemp,
                                        resulttemp.id
                                    ]
                                }
                                
                            }
                        }
                        tempIdUnico = result.getValue(result.columns[21])
                    }
                        
                }

            }
            var transactionDataString ='';
            var tabReport = ','
            if (scriptParameters.format === 'TXT'){
                tabReport = '|'
            }
            for(var k= 0; k<listcsv.length; k++){
                //let rowInString = listcsv[k][0] + "|" + listcsv[k][1] + "|" + listcsv[k][2] + "|"  + listcsv[k][3] + "|" + listcsv[k][4] + "|" + listcsv[k][5] + "|" + listcsv[k][6] + "|"  + listcsv[k][7] + "|" + listcsv[k][8] + "|" + listcsv[k][9] + "|" + listcsv[k][10] + "|" + "1" + "|" + "\n";
                let rowInString = listcsv[k][0] + tabReport + listcsv[k][1] + tabReport + listcsv[k][2] + tabReport  + listcsv[k][3] + tabReport + listcsv[k][4] + tabReport + listcsv[k][6].replace(/,/g, ' ') + tabReport + listcsv[k][5] + tabReport + listcsv[k][7] + tabReport + "1" + tabReport + "\n";
                log.error('rowInString', rowInString)
                transactionDataString += rowInString;
            }

        //     log.error('tamaño json', Object.keys(json).length);
        //     log.error('tamaño jsonGeneral', Object.keys(jsonGeneral).length);

        //     // Paso 2: Ordenar el array de objetos por el campo idUnico
        //     // Convertir el objeto en un array de objetos
        //     let jsonArray = Object.values(json);

        //     log.debug('jsonArray', jsonArray.length);

        //     // Ordenar el array por la propiedad 'idUnico'
        //     jsonArray.sort((a, b) => (a.idUnico > b.idUnico) ? 1 : -1);

        //     log.debug('fin ordenamiento', jsonArray.length);

        //     // Paso 3: Eliminar elementos duplicados basados en el campo idUnico
        //    let uniqueJsonArray = jsonArray.filter((obj, index, self) =>
        //     index === self.findIndex((t) => (
        //         t.idUnico === obj.idUnico
        //     ))
        //     );

        //     //uniqueJsonArray=jsonArray;

        //     log.debug('fin eliminacion duplicados', uniqueJsonArray.length);
        //     log.error('jsonArraay', jsonArray);

        //     // Paso 4: Convertir el array resultante de nuevo a un objeto JSON
        //     let sortedUniqueJson = {};
        //     uniqueJsonArray.forEach(obj => {
        //         sortedUniqueJson[obj.id] = {
        //             cuo: obj.cuo,
        //             documentType: obj.documentType,
        //             documentNumber: obj.documentNumber,
        //             fechaEmision: obj.fechaEmision,
        //             businessName: obj.businessName,
        //             montoxCobrar: obj.montoxCobrar,
        //             estado: obj.estado,
        //             idLinea: obj.idLinea,
        //             estado2: obj.estado2,
        //             appliedAmount: obj.appliedAmount,
        //             aplicadoTransaccion: obj.aplicadoTransaccion,
        //             periodo: obj.periodo,
        //             applyingAmount: obj.applyingAmount,
        //             applyingTransaction: obj.applyingTransaction,
        //             applyingTransactionPeriod: obj.applyingTransactionPeriod,
        //             periodo2: obj.periodo2,
        //             tipo: obj.tipo,
        //             numDocumento: obj.numDocumento,
        //             nombre: obj.nombre,
        //             nota: obj.nota,
        //             idUnico: obj.idUnico,
        //             periodocol1: obj.periodocol1,
        //             montoAplicar: obj.montoAplicar
        //         };
        //     });

        //     log.error('fin ordenamiento', sortedUniqueJson.length);

        //     //Paso 4: Formateo PLE
        //     let separator = scriptParameters.format == "CSV" ? "," : "|";
        //     var transactionDataString ='';
        //     var i=0;
        //     /*for (let key in uniqueJsonArray) {

        //         //if (uniqueJsonArray.hasOwnProperty(key)) {
        //             let record = uniqueJsonArray[key];
        //             json[key] = {};
        //             json[key].cuo = record.cuo;
        //             json[key].correlativo = record.correlativo;
        //             json2[key].documentType = record.documentType;
        //             json[key].documentNumber = record.documentNumber;
        //             json[key].fechaEmision = record.fechaEmision;
        //             json[key].businessName = record.businessName;
        //             json[key].codigocuenta = record.codigocuenta;
        //             json[key].montoxCobrar = record.montoxCobrar;
        //             json[key].state = '1';
        //             //OBTENER EL AÑO

        //             let rowInString = auxiliaryRecords.period.endDate + '|' + getRowInJson(separator, json[key])+'\n';
        //             transactionDataString += rowInString;
        //             // Haz lo que necesites con 'rowInString', como imprimirlo, almacenarlo, etc.
        //             //console.log(rowInString);
        //         //}
        //         i+=1;
        //     }*/
        //     log.error('uniqueJsonArray.length',uniqueJsonArray.length)
        //     for (let i = 0; i < uniqueJsonArray.length; i++) {
        //         let record = uniqueJsonArray[i];
        //         let key = i; // Puedes usar 'i' como clave si quieres mantener la numeración como clave en el nuevo objeto 'json'
        //         //log.error('record', record );
        //         record.neto=parseFloat(record.neto).toFixed(2);
        //         record.montoAplicar=parseFloat(record.montoAplicar).toFixed(2);
        //         record.montoxCobrar=parseFloat(record.montoxCobrar).toFixed(2);
        //         record.sumatoriaMontoxCobrar=parseFloat(record.sumatoriaMontoxCobrar).toFixed(2);
                

        //         if (record.neto===null || record.neto==='NaN')
        //                 record.neto=parseInt(0);

        //         /*if (record.neto==0 && record.montoAplicar==0)
        //             record.neto=record.sumatoriaMontoxCobrar - Math.abs(record.montoxCobrar);*/

        //         //if (Math.abs(record.neto)>0)
        //         //{
        //             /*if (Math.abs(record.montoxCobrar)>0)
        //             {
        //                 record.neto=record.neto-record.montoxCobrar;

        //             }*/
        //             /*if (record.businessName='I PERU ACABADOS S.A.C.')
        //             {
        //                 log.debug('record.businessName', record);
        //             }*/
                    
                
                
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.montoAplicar + "|" + "1" + "|" + "\n";
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.sumatoriaMontoxCobrar + "|" + "1" + "|" + "\n";
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.montoxCobrar + "|" + "1" + "|" + "\n";
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.cuo + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|"  + record.montoxCobrar + "1" + "|" + "\n";
        //             let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.cuo + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|"  + + record.sumatoriaMontoxCobrar + "|" + record.montoxCobrar + "|" + record.montoAplicar + "|" + record.neto + "|" + "1" + "|" + "\n";
            
        //             /*
        //                 json[key] = {};
        //                 json[key].cuo = record.cuo;
        //                 json[key].correlativo = record.correlativo;
        //                 json[key].documentType = record.documentType;
        //                 json[key].documentNumber = record.documentNumber;
        //                 json[key].fechaEmision = record.fechaEmision;
        //                 json[key].businessName = record.businessName;
        //                 json[key].codigocuenta = record.codigocuenta;
        //                 json[key].montoxCobrar = record.montoxCobrar;
        //                 json[key].state = '1';*/
        //                 //let objetoJson = JSON.parse(record);
        //                 //let rowInString = auxiliaryRecords.period.endDate + '|' + getConcatenatedFields(separator, + objetoJson) + '\n';
        //                 transactionDataString += rowInString;
        //                 //console.log(rowInString);
        //         //}
        //     }

            // log.error('fin de iteracion json', transactionDataString.length);
            var finalData='';
            //finalData = fileContentString + transactionDataString;
            finalData = fileContentString + transactionDataString;
            log.error('finalData', finalData);
            log.error('finalData', finalData.length);
            // let headerString = getHeader(scriptParameters.format);
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            //let separator = scriptParameters.format == "CSV" ? "," : "|";
            let auxiliaryFileContentSize = finalData.length;
            // saveFile(`${headerString}${finalData}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
            saveFile(`${finalData}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }

        const getTransactionDatav2 = (scriptParameters, environmentFeatures, auxiliaryRecords, accountIds) => {
            //OBTENER EL ULTIMO ARCHIVO DEL PROCESO ANTERIOR (SEARCH 1)
            var lastFileId=scriptParameters.auxiliaryInternalId;
            log.error('lastFileId', lastFileId);
            //let fileIdArraySplit = lastFileId.split("|");

            //SE OBTIENE EL CONTENIDO DEL ARCHIVO (fileContentString)
            // if (lastFileId)
                //SI EXISTE UN ULTIMO ARCHIVO DE PROCESO ANTERIOR SE CARGA PARA AÑADIR LOS RESULTADOS DE ESTA PROCESO
                //POR EL MOMENTO SE OMITE YA QUE EL PROCESO ANTERIO GENERA UN ARCHIVO .ZIP
            if(lastFileId){

            }
            var fileContentString = getFileIdString(lastFileId);
            //log.debug('fileContentString length', fileContentString.length);
            let savedSearch = search.load({ id: "customsearch_ns_pe_inv_bal_det_12_13_ar" });
            if (environmentFeatures.hasSubsidiaries) {
                let subsidiaryFilter = search.createFilter({
                    name: "subsidiary",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearch.filters.push(subsidiaryFilter);
            }

            let endDateFilter = search.createFilter({
                name: 'enddate',
                join: 'accountingperiod',
                operator: search.Operator.ONORBEFORE,
                values: auxiliaryRecords.period.endDate
            });
            //createddate
            log.debug('auxiliaryRecords.period.endDate', auxiliaryRecords.period.endDate)

            savedSearch.filters.push(endDateFilter);

            let pagedData1 = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });
            //pagedData1 = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE, page: pagedData1.pageRanges[pagedData1.currentIndex].page + 1 });
            let previousInternalId = "";
            let sumatoriaMontoxCobrar = 0;
            //agrupar por idunico para actualizar el movimiento acumulado
            var jsonGeneral=[];
            var json={};
            
            log.debug('pagedData1.length', pagedData1.length);
            log.debug('pagedData1.pageRanges.length', pagedData1.pageRanges.length);
            var acumulaMontoAplicadoGrupo=0;
            var idMontoGrupo;
            var listcsv = []
            var multiplicador = Math.pow(10, 2);
            let tempIdUnico = '';
            let MontoTotal = 0;
            for (let i = 0; i < pagedData1.pageRanges.length; i++) {
            // for (let i = 0; i < 1; i++) {

//                if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
                    let page1 = pagedData1.fetch({
                        index: pagedData1.pageRanges[i].index
                    });
                    //log.debug('page1.data.length', page1.data.length);
                    
                    for (let j = 0; j < page1.data.length; j++) {
                        //for (let j = 0; j < 1000; j++) {
                        //log.debug('page1.data.length inicio for', page1.data.length);
                        let result = page1.data[j];
                        let resultold = page1.data[j - 1];
                        // // log.error('columns', result.columns)
                        if(!tempIdUnico){
                            tempIdUnico = result.getValue(result.columns[21])
                        }
                        
                        // =SI(TOTAL MONTO A APLICAT=0;MONTO LINEA;SI(MONTO LINEA>0;ABS(MONTO LINEA)-ABS(TOTAL MONTO A APLICAR);(ABS(MONTO LINEA)-ABS(TOTAL MONTO A APLICAR))*-1))
                        if(tempIdUnico != result.getValue(result.columns[21])){
                            /*if (tempIdUnico==='311270')
                                    log.debug('if ' + tempIdUnico, + saldoNeto + ' - ' + MontoTotal + ' - ' + tempMontoTotalFormat);*/
                            var saldoNeto = resultold.getValue(resultold.columns[5])
                            if(!saldoNeto || saldoNeto === 'NaN'){
                                saldoNeto = 0
                            }
                            if(MontoTotal == 0){
                                var tempMontoTotalFormat = (Math.round((resultold.getValue(resultold.columns[5])*multiplicador)) / multiplicador).toFixed(2);
                            }else if (saldoNeto > 0 ){
                                var tempMontoTotalFormat = ((Math.abs(parseFloat(saldoNeto) * multiplicador) - Math.abs(parseFloat(MontoTotal) * multiplicador)) / multiplicador).toFixed(2);
                            }else if (saldoNeto < 0 ){
                                var tempMontoTotalFormat = (((Math.abs(parseFloat(saldoNeto) * multiplicador) - Math.abs(parseFloat(MontoTotal) * multiplicador)) / multiplicador) * (-1)).toFixed(2);
                            }
                            
                            
                            if(tempMontoTotalFormat != 0 ){
                                listcsv.push([
                                    resultold.getValue(resultold.columns[22]),
                                    resultold.getValue(resultold.columns[21]),
                                    "M" + resultold.id,
                                    resultold.getValue(resultold.columns[1]),
                                    resultold.getValue(resultold.columns[2]),
                                    resultold.getValue(resultold.columns[4]),
                                    resultold.getValue(resultold.columns[3]),
                                    // MontoTotal,
                                    // MontoTotal,
                                    // resultold.getValue(resultold.columns[5]),
                                    tempMontoTotalFormat,
                                    '1'
                                ])
                            }
                            else
                            {
                                //SI tempMontoTotalFormat ES = 0
                                /*listcsv.push([
                                    resultold.getValue(resultold.columns[22]),
                                    resultold.getValue(resultold.columns[21]),
                                    "M" + resultold.id,
                                    resultold.getValue(resultold.columns[1]),
                                    resultold.getValue(resultold.columns[2]),
                                    resultold.getValue(resultold.columns[4]),
                                    resultold.getValue(resultold.columns[3]),
                                    // MontoTotal,
                                    // MontoTotal,
                                    // resultold.getValue(resultold.columns[5]),
                                    //tempMontoTotalFormat,
                                    MontoTotal,
                                    '1'
                                ])*/
                                //if (tempIdUnico==='311270')
                                //log.debug('else ' + tempIdUnico, + saldoNeto + ' - ' + MontoTotal + ' - ' + tempMontoTotalFormat);
                            }

                            
                            tempIdUnico = result.getValue(result.columns[21])
                            MontoTotal = 0
                        }

                        if(tempIdUnico === result.getValue(result.columns[21])){
                            var periodo2 = result.getValue(result.columns[15])
                            var periodo1 = result.getValue(result.columns[12])
                            var tempMonto1 = result.getValue(result.columns[10])
                            var tempMonto2 = result.getValue(result.columns[13])
                            var tempMontoOrigen= result.getValue(result.columns[5])
                            if(!tempMonto1 || tempMonto1 === 'NaN'){
                                tempMonto1 = 0
                            }
                            if(!tempMonto2 || tempMonto2 === 'NaN'){
                                tempMonto2 = 0
                            }
                            
                            var aplicaalinea=false;
                            if(periodo1){
                                var periodo1Format = parseInt(periodo1.substring(periodo1.length-4));
                                if(periodo1Format<= parseInt(auxiliaryRecords.period.periodYear)){
                                    MontoTotal = ((Math.round(parseFloat(MontoTotal) * multiplicador) + (Math.round(parseFloat(tempMonto1) * multiplicador)) ) / multiplicador).toFixed(2);
                                    aplicaalinea=true;
                                    /*if (tempIdUnico==='311270')
                                        log.debug('id unico in periodo1Format', periodo1Format);*/
                                }
                            }
                            if(periodo2){
                                var periodo2Format = parseInt(periodo2.substring(periodo2.length-4));
                                if(periodo2Format<= parseInt(auxiliaryRecords.period.periodYear)){
                                    MontoTotal = ((Math.round(parseFloat(MontoTotal) * multiplicador) + ((Math.round(parseFloat(tempMonto2) * multiplicador)) * (-1)) ) / multiplicador).toFixed(2);
                                    aplicaalinea=true;
                                    /*if (tempIdUnico==='311270')
                                        log.debug('id unico in periodo2Format', periodo2Format);*/
                                }
                            }
                            //AGREGADO PARA EL CASO (311270)
                            /*if (MontoTotal===0)
                            {
                                MontoTotal=tempMontoOrigen;
                            }*/
                            /*if (tempIdUnico==='311270')
                            {
                                log.debug('caso 311270', MontoTotal + ' - ' + tempMonto1 + ' - ' + tempMonto2 + ' - ' + saldoNeto + ' - ' + tempMontoOrigen);
                            }*/

                            
                            
                            
                            
                            // if(periodo1 && tempMonto1){
                            //     var periodo1Format = parseInt(periodo1.substring(periodo1.length-4));
                                
                            //     if(periodo1Format<= parseInt(auxiliaryRecords.period.periodYear)){
                            //         var tempMonto = result.getValue(result.columns[10])
                            //         if(!tempMonto || tempMonto === 'NaN'){
                            //             tempMonto = 0
                            //         }
                            //         MontoTotal = ((Math.round(parseFloat(MontoTotal) * multiplicador) + Math.round(parseFloat(tempMonto) * multiplicador)) / multiplicador).toFixed(2);
                            //         // MontoTotal = Math.abs(parseFloat(MontoTotal)) + Math.abs(parseFloat(tempMonto));
                            //     }
                                
                            //     // log.error('data_temp', result)
                            //     // log.error('periodo', periodo2 + ' - ' + periodo1)
                                
                            // }else if (periodo2 && tempMonto2){
                            //     var periodo2Format = parseInt(periodo2.substring(periodo2.length-4));
                            //     if(periodo2Format <=parseInt(auxiliaryRecords.period.periodYear)){
                            //         var tempMonto = result.getValue(result.columns[13])
                            //         if(!tempMonto || tempMonto === 'NaN'){
                            //             tempMonto = 0
                            //         }
                            //         MontoTotal = ((Math.round(parseFloat(MontoTotal) * multiplicador) + Math.round(parseFloat(tempMonto) * multiplicador)) / multiplicador).toFixed(2);
                            //         // MontoTotal = Math.abs(parseFloat(MontoTotal)) + Math.abs(parseFloat(tempMonto));
                            //     }
                            // }
                        }
                        
                        // log.error('result.id - ' + j, result.id)
                        if(j == page1.data.length - 1){
                            
                            var saldoNeto = result.getValue(result.columns[5])
                            if(!saldoNeto || saldoNeto === 'NaN'){
                                saldoNeto = 0
                            }
                            var tempMontoTotalFormat = ((Math.abs(parseFloat(saldoNeto) * multiplicador) - Math.abs(parseFloat(MontoTotal) * multiplicador)) / multiplicador).toFixed(2);
                            // var tempMontoTotalFormat = Math.abs(saldoNeto) - Math.abs(parseFloat(MontoTotal));
                            listcsv.push([
                                result.getValue(result.columns[22]),
                                result.getValue(result.columns[21]),
                                "M" + result.id,
                                result.getValue(result.columns[1]),
                                result.getValue(result.columns[2]),
                                result.getValue(result.columns[4]),
                                result.getValue(result.columns[3]),
                                MontoTotal,
                                MontoTotal,
                                result.getValue(result.columns[5]),
                                tempMontoTotalFormat,
                                '1'
                            ])
                            tempIdUnico = ''
                            MontoTotal = 0
                        }
                        
                        // log.error('data', [
                        //         result.getValue(result.columns[22]),
                        //         result.getValue(result.columns[21]),
                        //         "M" + result.id,
                        //         result.getValue(result.columns[1]),
                        //         result.getValue(result.columns[2]),
                        //         result.getValue(result.columns[4]),
                        //         result.getValue(result.columns[3]),
                        //         result.getValue(result.columns[10]),
                        //         result.getValue(result.columns[13]),
                        //         result.getValue(result.columns[5]),
                        //         '',
                        //         '1'
                        //         ])
                }

            }
            // log.error('csvformat', listcsv)
            // let rowInString
            var transactionDataString ='';
            for(var k= 0; k<listcsv.length; k++){
                // log.error('elemento', listcsv[k])
                //let rowInString = listcsv[k][0] + "|" + listcsv[k][1] + "|" + listcsv[k][2] + "|"  + listcsv[k][3] + "|" + listcsv[k][4] + "|" + listcsv[k][5] + "|" + listcsv[k][6] + "|"  + listcsv[k][7] + "|" + listcsv[k][8] + "|" + listcsv[k][9] + "|" + listcsv[k][10] + "|" + "1" + "|" + "\n";
                let rowInString = listcsv[k][0] + "|" + listcsv[k][1] + "|" + listcsv[k][2] + "|"  + listcsv[k][3] + "|" + listcsv[k][4] + "|" + listcsv[k][5] + "|" + listcsv[k][6] + "|" + listcsv[k][7] + "|" + "1" + "|" + "\n";
                transactionDataString += rowInString;
            }

        //     log.error('tamaño json', Object.keys(json).length);
        //     log.error('tamaño jsonGeneral', Object.keys(jsonGeneral).length);

        //     // Paso 2: Ordenar el array de objetos por el campo idUnico
        //     // Convertir el objeto en un array de objetos
        //     let jsonArray = Object.values(json);

        //     log.debug('jsonArray', jsonArray.length);

        //     // Ordenar el array por la propiedad 'idUnico'
        //     jsonArray.sort((a, b) => (a.idUnico > b.idUnico) ? 1 : -1);

        //     log.debug('fin ordenamiento', jsonArray.length);

        //     // Paso 3: Eliminar elementos duplicados basados en el campo idUnico
        //    let uniqueJsonArray = jsonArray.filter((obj, index, self) =>
        //     index === self.findIndex((t) => (
        //         t.idUnico === obj.idUnico
        //     ))
        //     );

        //     //uniqueJsonArray=jsonArray;

        //     log.debug('fin eliminacion duplicados', uniqueJsonArray.length);
        //     log.error('jsonArraay', jsonArray);

        //     // Paso 4: Convertir el array resultante de nuevo a un objeto JSON
        //     let sortedUniqueJson = {};
        //     uniqueJsonArray.forEach(obj => {
        //         sortedUniqueJson[obj.id] = {
        //             cuo: obj.cuo,
        //             documentType: obj.documentType,
        //             documentNumber: obj.documentNumber,
        //             fechaEmision: obj.fechaEmision,
        //             businessName: obj.businessName,
        //             montoxCobrar: obj.montoxCobrar,
        //             estado: obj.estado,
        //             idLinea: obj.idLinea,
        //             estado2: obj.estado2,
        //             appliedAmount: obj.appliedAmount,
        //             aplicadoTransaccion: obj.aplicadoTransaccion,
        //             periodo: obj.periodo,
        //             applyingAmount: obj.applyingAmount,
        //             applyingTransaction: obj.applyingTransaction,
        //             applyingTransactionPeriod: obj.applyingTransactionPeriod,
        //             periodo2: obj.periodo2,
        //             tipo: obj.tipo,
        //             numDocumento: obj.numDocumento,
        //             nombre: obj.nombre,
        //             nota: obj.nota,
        //             idUnico: obj.idUnico,
        //             periodocol1: obj.periodocol1,
        //             montoAplicar: obj.montoAplicar
        //         };
        //     });

        //     log.error('fin ordenamiento', sortedUniqueJson.length);

        //     //Paso 4: Formateo PLE
        //     let separator = scriptParameters.format == "CSV" ? "," : "|";
        //     var transactionDataString ='';
        //     var i=0;
        //     /*for (let key in uniqueJsonArray) {

        //         //if (uniqueJsonArray.hasOwnProperty(key)) {
        //             let record = uniqueJsonArray[key];
        //             json[key] = {};
        //             json[key].cuo = record.cuo;
        //             json[key].correlativo = record.correlativo;
        //             json2[key].documentType = record.documentType;
        //             json[key].documentNumber = record.documentNumber;
        //             json[key].fechaEmision = record.fechaEmision;
        //             json[key].businessName = record.businessName;
        //             json[key].codigocuenta = record.codigocuenta;
        //             json[key].montoxCobrar = record.montoxCobrar;
        //             json[key].state = '1';
        //             //OBTENER EL AÑO

        //             let rowInString = auxiliaryRecords.period.endDate + '|' + getRowInJson(separator, json[key])+'\n';
        //             transactionDataString += rowInString;
        //             // Haz lo que necesites con 'rowInString', como imprimirlo, almacenarlo, etc.
        //             //console.log(rowInString);
        //         //}
        //         i+=1;
        //     }*/
        //     log.error('uniqueJsonArray.length',uniqueJsonArray.length)
        //     for (let i = 0; i < uniqueJsonArray.length; i++) {
        //         let record = uniqueJsonArray[i];
        //         let key = i; // Puedes usar 'i' como clave si quieres mantener la numeración como clave en el nuevo objeto 'json'
        //         //log.error('record', record );
        //         record.neto=parseFloat(record.neto).toFixed(2);
        //         record.montoAplicar=parseFloat(record.montoAplicar).toFixed(2);
        //         record.montoxCobrar=parseFloat(record.montoxCobrar).toFixed(2);
        //         record.sumatoriaMontoxCobrar=parseFloat(record.sumatoriaMontoxCobrar).toFixed(2);
                

        //         if (record.neto===null || record.neto==='NaN')
        //                 record.neto=parseInt(0);

        //         /*if (record.neto==0 && record.montoAplicar==0)
        //             record.neto=record.sumatoriaMontoxCobrar - Math.abs(record.montoxCobrar);*/

        //         //if (Math.abs(record.neto)>0)
        //         //{
        //             /*if (Math.abs(record.montoxCobrar)>0)
        //             {
        //                 record.neto=record.neto-record.montoxCobrar;

        //             }*/
        //             /*if (record.businessName='I PERU ACABADOS S.A.C.')
        //             {
        //                 log.debug('record.businessName', record);
        //             }*/
                    
                
                
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.montoAplicar + "|" + "1" + "|" + "\n";
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.sumatoriaMontoxCobrar + "|" + "1" + "|" + "\n";
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.idUnico + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|" + record.montoxCobrar + "|" + "1" + "|" + "\n";
        //             //let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.cuo + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|"  + record.montoxCobrar + "1" + "|" + "\n";
        //             let rowInString= record.periodocol1 + "|" + record.idUnico + "|" + "M" + record.cuo + "|"  + record.documentType + "|" + record.documentNumber + "|" + record.fechaEmision + "|" + record.businessName + "|"  + + record.sumatoriaMontoxCobrar + "|" + record.montoxCobrar + "|" + record.montoAplicar + "|" + record.neto + "|" + "1" + "|" + "\n";
            
        //             /*
        //                 json[key] = {};
        //                 json[key].cuo = record.cuo;
        //                 json[key].correlativo = record.correlativo;
        //                 json[key].documentType = record.documentType;
        //                 json[key].documentNumber = record.documentNumber;
        //                 json[key].fechaEmision = record.fechaEmision;
        //                 json[key].businessName = record.businessName;
        //                 json[key].codigocuenta = record.codigocuenta;
        //                 json[key].montoxCobrar = record.montoxCobrar;
        //                 json[key].state = '1';*/
        //                 //let objetoJson = JSON.parse(record);
        //                 //let rowInString = auxiliaryRecords.period.endDate + '|' + getConcatenatedFields(separator, + objetoJson) + '\n';
        //                 transactionDataString += rowInString;
        //                 //console.log(rowInString);
        //         //}
        //     }

            // log.error('fin de iteracion json', transactionDataString.length);
            var finalData='';
            //finalData = fileContentString + transactionDataString;
            finalData = fileContentString + transactionDataString;
            log.error('finalData', finalData.length);
            // let headerString = getHeader(scriptParameters.format);
            let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
            //let separator = scriptParameters.format == "CSV" ? "," : "|";
            let auxiliaryFileContentSize = finalData.length;
            // saveFile(`${headerString}${finalData}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
            log.error('finalData',finalData)
            saveFile(`${finalData}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
        }


        const getRowInString = (searchResult, separator, json, endDate) => {
            let columns = searchResult.columns;
            let rowString = "";
            let { period, cuo, correlativo, documentType, documentNumber, businessName, fechaEmision, codigocuenta, montoxCobrar, state } = json;
            let value = "";
            let estado = '';
            let year;
        
            if (endDate) {
                let dateParts = endDate.split('/');
                if (dateParts.length === 3) {
                    let year = dateParts[2];
                    let month = dateParts[1].padStart(2, '0');
                    let day = dateParts[0].padStart(2, '0');
                    value = `${year}${month}${day}${separator}`; 
                }
                if (year === endDate) {
                    estado = '1';
                } else {
                    estado = '9';
                }
            }

            for (let i = 0; i < 7; i++) {
                if (i == 0) {
                    value += cuo + separator;
                    if (correlativo) {
                        //let prefijo = 'M';
                        //value += `${prefijo}${cuo}${separator}`;
                        value += 'M' + cuo ;
                    }
                }
                if (i == 1) value += documentType;
                if (i == 2) value += documentNumber == '- None -' ? '' : documentNumber;
                if (i == 4) value += fechaEmision;
                if (i == 3) value += businessName == '- None -' ? '' : businessName;
                //if (i == 5) value += montoxCobrar == '.00' ? '0.00' : montoxCobrar;
                if (i == 5) value += codigocuenta == '- None -' ? '' : codigocuenta;
                if (i == 6) {
                    let montoxCobrarValue = parseFloat(montoxCobrar);
                    value += montoxCobrarValue === '.00' ? '0.00' : montoxCobrarValue.toFixed(2);
                }
                value += separator; // Agregar separador después de cada valor
            }
        
            // Eliminar el último separador
            value = value.slice(0, -separator.length);
        
            // Concatenar estado si es necesario
            value += `${estado}${separator}`;
        
            return `${value}\n`;
        }
        

        const lengthInUtf8Bytes = (string) => {
            let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }

        const executeScriptRecall = (scriptParameters) => {
            let params = {}

            params["custscript_ns_ple_12_ap_subsidiary"] = scriptParameters.subsidiaryId;
            params["custscript_ns_ple_12_ap_period_sc"] = scriptParameters.periodId;
            params["custscript_ns_ple_12_ap_format"] = scriptParameters.format;
            params["custscript_ns_ple_12_acc_ap_book"] = scriptParameters.accbook;
            params["custscript_ns_ple_12_ap_auxfilenu"] = scriptParameters.auxiliaryFileNumber;
            params["custscript_ns_ple_12_ap_auxintid"] = scriptParameters.auxiliaryInternalId;
            params["custscript_ns_ple_12_logid_ap_sch"] = scriptParameters.logRecordId
            let scheduledTask = task.create({
                taskType: task.TaskType.SCHEDULED_SCRIPT,
                scriptId: 'customscript_ns_ple_12_schdl_ap',
                deploymentId: '	customdeploy_ns_ple_12_schdl_ap',
                params: params
            });
            scheduledTask.submit();
        }

        const getHeader = (documentFormat) => {
            if (documentFormat != "CSV") return "";
            return "Periodo, CUO, Nro. Correlativo, Tipo de Documento identidad, Numero de Documento, Fecha de emision, Razon Social, Monto por pagar, Estado de la Operacion\n";
        }

        const saveFile = (fileContent, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize) => {
            let fileName = getFileName(auxiliaryRecords, auxiliaryFileNumber, auxiliaryFileContentSize);
            fileName = scriptParameters.format == "CSV" ? `${fileName}.csv` : `${fileName}.txt`;
            let fileType = scriptParameters.format == "CSV" ? file.Type.CSV : file.Type.PLAINTEXT;
            let createdFile = createFile(fileName, fileType, fileContent, file.Encoding.UTF8, scriptParameters.folderId)
            let fileId = createdFile.save();
            let loadedFile = file.load({ id: fileId });
            let logRecordId = auxiliaryFileNumber == 0 ? scriptParameters.logRecordId : createLogRecord(scriptParameters, environmentFeatures.hasSubsidiaries, auxiliaryRecords);
            log.error("saveFile", fileName);
            updateLogRecord(logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords);
        }

        const getFileName = (auxiliaryRecords, fileNumber, auxiliaryFileContentSize) => {
            let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
            return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231030300011${withData}11_${fileNumber}`;
        }

        const createFile = (name, fileType, contents, encoding, folder) => {

          log.debug('Error Create File', name + ' ' + fileType + ' ' + encoding + ' ' +  folder);
            return file.create({
                name,
                fileType,
                contents,
                encoding,
                folder
            });
        }

        const updateLogRecord = (logRecordId, loadedFile, fileName, scriptParameters, environmentFeatures, auxiliaryRecords) => {
            let values = {}
            if (environmentFeatures.hasSubsidiaries) {
                values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId
            }
            values.custrecord_ns_report_log = fileName;
            values.custrecord_ns_status_log = 'Generated';
            values.custrecord_ns_book_log = 'Reporte Inv. Balance - Detalle 12';
            if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
                if (auxiliaryRecords.multibookname != '' && auxiliaryRecords.multibookname != null) {
                  values.custrecord_ns_book_log += ' - ' + auxiliaryRecords.multibookname
                // log.debug('name', nametemp)
                }
            }
            values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;
            return record.submitFields({
                type: "customrecord_ns_custrec_gen_logs",
                id: logRecordId,
                values
            });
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
            var reportName = 'Reporte Inv. Balance - Detalle 12';
            if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
                if (auxiliaryRecords.multibookname != '' && auxiliaryRecords.multibookname != null) {
                  reportName += ' - ' + auxiliaryRecords.multibookname
                // log.debug('name', nametemp)
                }
            }
            logRecord.setValue("custrecord_ns_book_log", reportName);
            logRecord.setValue("custrecord_ns_periodo_log", auxiliaryRecords.period.periodIdForLog);
            return logRecord.save();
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
            // log.error("periodId", periodId);
            return periodId;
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
            log.debug(accountsStr)
            // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los dos primeros dígitos.
            var formulaTextAccounts='CASE WHEN SUBSTRING({number},1,2) IN ('+ accountsStr + ') THEN 1 ELSE 0 END';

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

                log.debug('Subsidiary', subsidiary);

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
                    var contextFilter2 = search.createFilter({
                        name: 'number',
                        operator: search.Operator.STARTSWITH,
                        values: Accounts[i]
                    });
                    accountSearch.filters.push(contextFilter2);
                }
                
                log.debug("Número de cuenta",Accounts[i]);

                accountSearch.run().each(function(result) {
                    var accountId = result.getValue('internalid');
                    accountIds.push(accountId);
                    return true; // Continúa procesando los resultados.
                });
                log.debug("Cuentas de este número",accountIds);
            }
            log.debug('Texto formula',formulaTextAccounts);

            return accountIds;
        }

        return {
            execute
        }
    }
);