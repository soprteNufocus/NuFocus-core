/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
/*
 *  Author: Partnersly SA
 *  Date: December 2022
 *  Details: Script encargado de obtener y setear el tipo de cambio de localización en la transacción en caso de  aplicar (se ejecutar al guardar la transacción).
 */
define([`N/runtime`, `N/search`, `N/format`, 'N/ui/serverWidget','N/log','./NF - Tax Group Manager/NF_Library_TaxGroupManager.Uret', './ns_library_ple_transac_eeff.js'],

function(runtime, search, format, serverWidget, log, TaxGroupManager_Uret, libraryReportEEFF) {
   
    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {string} scriptContext.type - Trigger type
     * @param {Form} scriptContext.form - Current form
     * @Since 2015.2
     */
    function beforeLoad(scriptContext) {

      log.debug('BeforeLoad NEW', scriptContext.newRecord.type);
      var currentRecord = scriptContext.newRecord;
      var subsidiary = currentRecord.getValue('subsidiary');
      //if (validarFeature(subsidiary, 14)) {
         libraryReportEEFF.createByBeforeLoad(scriptContext, serverWidget)
      //}
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function beforeSubmit(scriptContext) {

        const processName = `PTLY - Get Localization Exchange Rate (UE) - beforeSubmit`;

      log.debug('BeforeSubmit', scriptContext.newRecord.type)
      
        try
        {
        
            const currentRecord = scriptContext.newRecord;
            const currScript = runtime.getCurrentScript();
            const executionContext = runtime.executionContext
            const recId = currentRecord.id;
            const recType = currentRecord.type;
          log.debug('executionContext',executionContext);
          //log.debug('TaxGroupManager_Uret',"currentRecord : " + scriptContext.currentRecord + " mode : "+scriptContext.type);

          TaxGroupManager_Uret.executeAndUpdate({
            currentRecord : scriptContext.newRecord,
            save : false,
            mode : scriptContext.type
          })

            //const baserecordtype = currentRecord.getValue("baserecordtype");
            //const transactions = ["customerdeposit", "vendorprepayment", "creditcardcharge", "journalentry"];
            //for(const transac of transactions){
                libraryReportEEFF.verifyByBeforeSubmit(scriptContext) 
            //}

          if (executionContext != 'USERINTERFACE'){
            if (!isEmpty(currentRecord))
            {
              // FEATURE DE SUBSIDIARIA
                let featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
                 });  
              //LOCALIZATION EXCHANGE RATE FEATURE ID
                let featureId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_1`);

                //SUBSIDIARY BASE CURRENCY ID
                const baseCurrSubId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_2`);

                //LA MONEDA DE LA TRANSACCION DEBE SER IGUAL AL PARAMETRO CONFIGURADO (USD)
                const transCurrencyId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_3`);

                //IDENTIFICADOR NUMERICO DE TRANSACCION NETSUITE
                const ntype = currentRecord.getValue({
                    fieldId: `ntype`
                });

                //SUBSIDIARY
                if (featureSubsidiary || featureSubsidiary == 'T') {
                  const subsidiary = currentRecord.getValue({
                    fieldId: `subsidiary`
                });
                } else {
                  const subsidiary = 1;
                }
                

                //INDICADOR DE FEATURE ACTIVO
                let featureActivo = false;

                //INDICADOR DE QUE MONEDA BASE DE LA SUBSIDIARIA ES IGUAL AL VALOR INDICADO POR PARAMETRO (SOLES)
                let baseCurrency = false;

                //INDICADOR DE USO DE TIPO DE CAMBIO COMPRA
                let tcCompra = false;

                //INDICADOR DE USO DE TIPO DE CAMBIO VENTA
                let tcVenta = false;

                //INDICADOR DE USO DE TIPO DE CAMBIO AMBAS
                let tcAmbas = false;

                if (!isEmpty(subsidiary))
                {
                    if (isEmpty(featureId))
                        featureId = 9;

                    let params = {
                        subsidiary: subsidiary,
                        featureId: featureId
                    };
                    log.debug(processName,`92. params: ${JSON.stringify(params)}`);

                    let resultGetFeature = getFeature(params);
                    log.debug(processName,`95. resultGetFeature: ${JSON.stringify(resultGetFeature)}`);
                
                    if (!resultGetFeature.error)
                    {
                        //SI SE ENCUENTRA INFORMACION ES PORQUE EL FEATURE ESTA ACTIVO PARA LA SUBSIDIARIA DE LA TRANSACCION
                        if (resultGetFeature.data.length > 0)
                        {
                            featureActivo = true;

                            let resultGetSubsidiary = getSubsidiary(params);
                            log.debug(processName,`105. resultGetSubsidiary: ${JSON.stringify(resultGetSubsidiary)}`);

                            if (!resultGetSubsidiary.error)
                            {
                                if (resultGetSubsidiary.data.length > 0)
                                {
                                    const subsidiaryData = resultGetSubsidiary.data[0];

                                    //SI LA MONEDA BASE DE LA SUBSIDIARIA DE LA TRANSACCION ES IGUAL AL PARAMETRO CONFIGURADO (SOLES)
                                    if (subsidiaryData.baseCurrSubId == baseCurrSubId)
                                    {
                                        baseCurrency = true;

                                        let resultGetNsConfigTC = getNsConfigTC(params);
                                        log.debug(processName,`119. ntype: ${ntype} - resultGetNsConfigTC: ${JSON.stringify(resultGetNsConfigTC)}`);

                                        if (!resultGetNsConfigTC.error)
                                        {
                                            if (resultGetNsConfigTC.data.length > 0)
                                            {
                                                const NsConfigTC = resultGetNsConfigTC.data[0];
                                                let transCompraArray = [];
                                                let transVentaArray = [];
                                                let transAmbasArray = [];

                                                //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC DE COMPRA
                                                if (!isEmpty(NsConfigTC.transCompra))
                                                {
                                                    transCompraArray = NsConfigTC.transCompra.split(`,`);
                                                    log.debug(processName,`134. transCompraArray: ${JSON.stringify(transCompraArray)}`);
                                                    if (transCompraArray.length > 0)
                                                    {
                                                        let resultFilter = transCompraArray.filter(element => (element == ntype));
                                                        if (resultFilter.length > 0)
                                                        {
                                                            tcCompra = true;
                                                        }
                                                    }
                                                }

                                                //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC DE VENTA
                                                if (!isEmpty(NsConfigTC.transVenta))
                                                {
                                                    transVentaArray = NsConfigTC.transVenta.split(`,`);
                                                    log.debug(processName,`149. transVentaArray: ${JSON.stringify(transVentaArray)}`);
                                                    if (transVentaArray.length > 0)
                                                    {
                                                        let resultFilter = transVentaArray.filter(element => (element == ntype));
                                                        if (resultFilter.length > 0)
                                                        {
                                                            tcVenta = true;
                                                        }
                                                    }
                                                }

                                                //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC AMBOS
                                                if (!isEmpty(NsConfigTC.transAmbas))
                                                {
                                                    transAmbasArray = NsConfigTC.transAmbas.split(`,`);
                                                    log.debug(processName,`160. transAmbasArray: ${JSON.stringify(transAmbasArray)}`);
                                                    if (transAmbasArray.length > 0)
                                                    {
                                                        let resultFilter = transAmbasArray.filter(element => (element == ntype));
                                                        if (resultFilter.length > 0)
                                                        {
                                                            tcAmbas = true;
                                                        }
                                                    }
                                                }

                                                log.debug(processName,`175. tcCompra: ${tcCompra} - tcVenta: ${tcVenta} - tcAmbas: ${tcAmbas}`);

                                                //TRANDATE
                                                const trandate = currentRecord.getValue({
                                                    fieldId: `trandate`
                                                });

                                                if (!isEmpty(trandate))
                                                {
                                                    let fieldIdCurrency = `currency`;
                                                    
                                                    if (recType == `expensereport`)
                                                        fieldIdCurrency = `expensereportcurrency`;
                            
                                                    //CURRENCY
                                                    const currency = currentRecord.getValue({
                                                        fieldId: fieldIdCurrency
                                                    });

                                                    if (!isEmpty(currency))
                                                    {
                                                        //CURRENCY CURRENT = CURRENCY PARAM
                                                        if (currency == transCurrencyId)
                                                        {                                                                    
                                                            params = {
                                                                subsidiary: subsidiary,
                                                                trandate: trandate,
                                                                featureId: featureId,
                                                                baseCurrSubId: baseCurrSubId,
                                                                transCurrencyId: transCurrencyId
                                                            };
                                                            log.debug(processName,`201. params: ${JSON.stringify(params)}`);

                                                            let resultGetNsTC = getNsTC(params);
                                                            log.debug(processName,`204. resultGetNsTC: ${JSON.stringify(resultGetNsTC)}`);

                                                            if (!resultGetNsTC.error)
                                                            {
                                                                if (resultGetNsTC.data.length > 0)
                                                                {
                                                                    if (tcCompra)
                                                                    {
                                                                        let fieldIdExchangeRate = `exchangerate`;

                                                                        if (recType == `expensereport`)
                                                                            fieldIdExchangeRate = `expensereportexchangerate`;

                                                                        log.debug(processName, `212. Usar TC Compra: ${resultGetNsTC.data[0].tcCompra}.`);
                                                                        
                                                                        currentRecord.setValue({
                                                                            fieldId: fieldIdExchangeRate,
                                                                            value: resultGetNsTC.data[0].tcCompra,
                                                                            ignoreFieldChange: true
                                                                        });
                                                                    }
                                                                    else
                                                                    {
                                                                        if (tcVenta)
                                                                        {
                                                                            let fieldIdExchangeRate = `exchangerate`;

                                                                            if (recType == `expensereport`)
                                                                                fieldIdExchangeRate = `expensereportexchangerate`;

                                                                            log.debug(processName, `224. Usar TC Venta: ${resultGetNsTC.data[0].tcVenta}.`);
                                                                            currentRecord.setValue({
                                                                                fieldId: fieldIdExchangeRate,
                                                                                value: resultGetNsTC.data[0].tcVenta,
                                                                                ignoreFieldChange: true
                                                                            });
                                                                        }
                                                                        else
                                                                        {
                                                                            if (tcAmbas)
                                                                            {
                                                                                log.debug(processName, `235. Usar TC a selección del usuario (Compra o Venta)`);
                                                                                
                                                                                let typeER = currentRecord.getValue({
                                                                                    fieldId: `custbody_ns_tipo_tc`
                                                                                });
                                                                                log.debug(processName, `240. typeER: ${typeER}`);
                                                                                let auxValue = null;
    
                                                                                if (!isEmpty(typeER))
                                                                                {
                                                                                    let typeERCompra = null;
                                                                                    let typeERVenta = null;

                                                                                    let resultTNsTipoTC = getNsTipoTC();
                                                                                    log.debug(processName, `249. resultTNsTipoTC: ${JSON.stringify(resultTNsTipoTC)}`);

                                                                                    if (!resultTNsTipoTC.error)
                                                                                    {
                                                                                        if (resultTNsTipoTC.data.length > 0)
                                                                                        {
                                                                                            let resultFilterCompra = resultTNsTipoTC.data.filter(element => (element.typeTcId == 1));

                                                                                            if (resultFilterCompra.length > 0)
                                                                                            {
                                                                                                typeERCompra = resultFilterCompra[0].typeTcId;
                                                                                                log.debug(processName, `260. typeERCompra: ${typeERCompra}`);

                                                                                                let resultFilterVenta = resultTNsTipoTC.data.filter(element => (element.typeTcId == 2));

                                                                                                if (resultFilterVenta.length > 0)
                                                                                                {
                                                                                                    typeERVenta = resultFilterVenta[0].typeTcId;
                                                                                                    log.debug(processName, `267. typeERVenta: ${typeERVenta}`);

                                                                                                    if (typeER == typeERCompra)
                                                                                                    {
                                                                                                        auxValue = resultGetNsTC.data[0].tcCompra;
                                                                                                    }
                                                                                                    else
                                                                                                    {
                                                                                                        if (typeER == typeERVenta)
                                                                                                        {
                                                                                                            auxValue = resultGetNsTC.data[0].tcVenta;
                                                                                                        }
                                                                                                    }
                                                                                                    log.debug(processName, `280. auxValue: ${auxValue}`);
                                                                                                    if (!isEmpty(auxValue))
                                                                                                    {
                                                                                                        let fieldIdExchangeRate = `exchangerate`;

                                                                                                        if (recType == `expensereport`)
                                                                                                            fieldIdExchangeRate = `expensereportexchangerate`;

                                                                                                        currentRecord.setValue({
                                                                                                            fieldId: fieldIdExchangeRate,
                                                                                                            value: auxValue,
                                                                                                            ignoreFieldChange: true
                                                                                                        });
                                                                                                    }
                                                                                                }
                                                                                                else
                                                                                                {
                                                                                                    log.error(processName, `292. Error no se encontró registro de "NS Tipo TC" de centa con ID: 2.`);
                                                                                                }
                                                                                            }
                                                                                            else
                                                                                            {
                                                                                                log.error(processName, `297. Error no se encontró registro de "NS Tipo TC" de compra con ID: 1.`);
                                                                                            }
                                                                                        }
                                                                                        else
                                                                                        {
                                                                                            log.error(processName, `307. No se encontró información en registro personalizado "NS Tipo TC".`);
                                                                                        }
                                                                                    }
                                                                                    else
                                                                                    {
                                                                                        log.error(processName, `307. Ocurrio un error al consultar información sobre registro personalizado "NS Tipo TC" Detalle: ${resultTNsTipoTC.message}.`);
                                                                                    }
                                                                                }
                                                                            }
                                                                        }
                                                                    }
                                                                }
                                                                else
                                                                {
                                                                    log.error(processName, `316. No se encontró información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate}.`);
                                                                }
                                                            }
                                                            else
                                                            {
                                                                log.error(processName, `321. Ocurrio un error al consultar información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate} - Detalle: ${resultGetNsTC.message}.`);
                                                            }
                                                        }
                                                    }
                                                    else
                                                    {
                                                        log.error(processName,`327. No se encontró campo "Currency" en la transacción actual`);
                                                    }
                                                }
                                                else
                                                {
                                                    log.error(processName,`332. No se encontró campo "Trandate" en la transacción actual`);
                                                }
                                            }
                                            else
                                            {
                                                log.error(processName, `337. No se encontró información sobre registro personalizado "NS Configuración TC" con subsidiary ID: ${subsidiary}.`);
                                            }
                                        }
                                        else
                                        {
                                            log.error(processName, `342. Ocurrio un error al consultar información sobre registro personalizado "NS Configuración TC" con subsidiary ID: ${subsidiary} - Detalle: ${resultGetNsConfigTC.message}.`);
                                        }
                                    }
                                }
                                else
                                {
                                    log.error(processName, `348. No se encontró información sobre registro "Subsidiary" con ID: ${subsidiary}`);
                                }
                            }
                            else
                            {
                                log.error(processName, `353. Ocurrio un error al consultar información sobre registro "Subsidiary" con ID: ${subsidiary} - Detalle: ${resultGetSubsidiary.message}`);
                            }
                        }
                        else
                        {
                            log.error(processName, `358. No se encontró información sobre registro personalizado "NS PE Features" con feature ID: ${featureId}.`);
                        }
                    }
                    else
                    {
                        log.error(processName, `363. Ocurrio un error al consultar información sobre registro personalizado "NS PE Features" con feature ID: ${featureId} - Detalle: ${resultGetFeature.message}.`);
                    }
                }
                else
                {
                    log.error(processName,`386. No se encontró campo "Subsidiary" en la transacción actual. Transaction type: ${recType}.`);
                }

                //MANEJO A NIVEL DE SUBLISTA - INICIO
                //SI EL FEATURE ESTA ACTIVO SE AVANZA CON VALIDACION A NIVEL DE LINEA EN CASO DE APLICAR
                if (featureActivo)
                {
                    log.debug(processName,`375. ntype: ${ntype} - scriptContext: ${JSON.stringify(scriptContext)}`);

                    if (!isEmpty(ntype))
                    {
                        let resultConfigTCSublist = getNsConfigTCSublist();
                        log.debug(processName,`380. resultConfigTCSublist: ${JSON.stringify(resultConfigTCSublist)}`);

                        if (!resultConfigTCSublist.error)
                        {
                            if (resultConfigTCSublist.data.length > 0)
                            {
                                //SE VALIDA SI EXISTE CONFIGURACION PARA LA TRANSACCION ACTUAL
                                let resultFilter = resultConfigTCSublist.data.filter(element => (element.transType == ntype));
                                log.debug(processName,`388. resultFilter: ${JSON.stringify(resultFilter)}`);

                                if (resultFilter.length > 0)
                                {
                                    for (let i = 0; i < resultFilter.length; i++)
                                    {
                                        let elementSublistQty = currentRecord.getLineCount({
                                            sublistId: resultFilter[i].sublistId
                                        });

                                        log.debug(processName,`398. Configuracion con ID: ${resultFilter[i].id} - elementSublistQty: ${elementSublistQty}`);

                                        for (let j = 0; j < elementSublistQty; j++)
                                        {
                                            const trandate = currentRecord.getSublistValue({
                                                sublistId: resultFilter[i].sublistId,
                                                fieldId: resultFilter[i].dateFieldId,
                                                line: j
                                            });

                                            log.debug(processName,`408. Configuracion con ID: ${resultFilter[i].id} - Indice J: ${j} - trandate: ${trandate}`);

                                            if (!isEmpty(trandate))
                                            {
                                                let currencyTransac = null;
                                                let calculateLine = true;
                                                //CURRENCY
                                                const currency = currentRecord.getSublistValue({
                                                    sublistId: resultFilter[i].sublistId,
                                                    fieldId: resultFilter[i].currencyFieldId,
                                                    line: j
                                                });

                                                if (recType == `expensereport`)
                                                {
                                                    //CURRENCY
                                                    currencyTransac = currentRecord.getValue({
                                                        fieldId: `expensereportcurrency`
                                                    });
        
                                                    if (currency == transCurrencyId && currencyTransac == transCurrencyId)
                                                        calculateLine = false;
                                                }
                        
                                                log.debug(processName,`419. Configuracion con ID: ${resultFilter[i].id} - Indice J: ${j} - currency: ${currency} - calculateLine: ${calculateLine}`);

                                                if (calculateLine)
                                                {
                                                    if (!isEmpty(currency))
                                                    {
                                                        //CURRENCY CURRENT = CURRENCY PARAM
                                                        if (currency == transCurrencyId)
                                                        {
                                                            let params = {
                                                                trandate: trandate,
                                                            };
                                                            log.debug(processName,`429. params: ${JSON.stringify(params)}`);
                                        
                                                            //SI LA MONEDA BASE DE LA SUBSIDIARIA DE LA TRANSACCION ES IGUAL AL PARAMETRO CONFIGURADO
                                                            if (baseCurrency)
                                                            {
                                                                //SI SE ENCUENTRA INFORMACION ES PORQUE EL FEATURE ESTA ACTIVO PARA LA SUBSIDIARIA DE LA TRANSACCION
                                                                if (featureActivo)
                                                                {            
                                                                    let resultGetNsTC = getNsTC(params);
                                                                    log.debug(processName,`438. resultGetNsTC: ${JSON.stringify(resultGetNsTC)}`);

                                                                    if (!resultGetNsTC.error)
                                                                    {
                                                                        if (resultGetNsTC.data.length > 0)
                                                                        {
                                                                            if (tcCompra)
                                                                            {
                                                                                log.debug(processName, `446. Usar TC Compra: ${resultGetNsTC.data[0].tcCompra}.`);
                                                                                
                                                                                currentRecord.setSublistValue({
                                                                                    sublistId: resultFilter[i].sublistId,
                                                                                    fieldId: resultFilter[i].exchRateFieldId,
                                                                                    value: resultGetNsTC.data[0].tcCompra,
                                                                                    line: j,
                                                                                    ignoreFieldChange: true
                                                                                });
                                                                            }
                                                                            else
                                                                            {
                                                                                if (tcVenta)
                                                                                {
                                                                                    log.debug(processName, `474. Usar TC Venta: ${resultGetNsTC.data[0].tcVenta}.`);

                                                                                    currentRecord.setCurrentSublistValue({
                                                                                        sublistId: resultFilter[i].sublistId,
                                                                                        fieldId: resultFilter[i].exchRateFieldId,
                                                                                        value: resultGetNsTC.data[0].tcVenta,
                                                                                        line: j,
                                                                                        ignoreFieldChange: true
                                                                                    });
                                                                                }
                                                                            }
                                                                        }
                                                                        else
                                                                        {
                                                                            log.error(processName, `503. No se encontró información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate}.`);
                                                                        }
                                                                    }
                                                                    else
                                                                    {
                                                                        log.error(processName, `508. Ocurrio un error al consultar información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate} - Detalle: ${resultGetNsTC.message}.`);
                                                                    }
                                                                }
                                                                else
                                                                {
                                                                    log.error(processName, `513. No se encontró información sobre registro personalizado "NS PE Features" con feature ID: ${featureId} - Subsidiary ID: ${subsidiary}.`);
                                                                }
                                                            }
                                                        }
                                                        else
                                                        {
                                                            log.error(processName,`519. No se ejecuta busqueda de tipo de cambio porque la moneda seleccionada no es "USD"`);
                                                        }
                                                    }
                                                    else
                                                    {
                                                        log.error(processName,`524. No se encontró campo "Currency" en la transacción actual`);
                                                    }
                                                }
                                            }
                                            else
                                            {
                                                log.error(processName,`529. No se encontró campo "Trandate" en la transacción actual`);
                                            }
                                        }//END FOR SUBLIST FIELDS
                                    }//END FOR CONFIGURATION "NS CONFIGURACION TC SUBLIST"
                                }
                                else
                                {
                                    log.error(processName,`536. No se encontró información en el registro personalizado "NS Configuracion TC Sublist" para la transacción actual - recType: ${recType} - ntype: ${ntype}.`)
                                }
                            }
                            else
                            {
                                log.error(processName,`541. No se encontró información en el registro personalizado "NS Configuracion TC Sublist".`);
                            }
                        }
                        else
                        {
                            log.error(processName,`546. Error al obtener información del registro personalizado "NS Configuracion TC Sublist" - Detalle: ${resultConfigTCSublist.message}.`);
                        }
                    }
                }
                //MANEJO A NIVEL DE SUBLISTA - FIN
            }
          }

            
        }
        catch(e)
        {
            log.error(processName, `Excepción en función beforeSubmit - Detalles: ${JSON.stringify(e)}`);
        }
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function afterSubmit(scriptContext) {

    }

    let isEmpty = (value) => {

        if (value === ``)
        {
            return true;
        }

        if (value === null)
        {
            return true;
        }

        if (value === undefined)
        {
            return true;
        }

        if (value === `undefined`)
        {
            return true;
        }

        if (value === `null`)
        {
            return true;
        }

        return false;
    }

    let getSubsidiary = (params) => {

        const processName = `NS PE Get Localization Exchange Rate (UE) - getSubsidiary`;

        let resp = { error: false, message: ``, data: [] };

        try
        {
            let saveSearch = search.create({
                type: `subsidiary`,
                columns: [{
                    name: `internalid`
                },
                {
                    name: `name`
                },
                {
                    name: `currency`
                }],
                filters: [{
                    name: `isinactive`,
                    operator: search.Operator.IS,
                    values: false
                },
                {
                    name: `internalid`,
                    operator: search.Operator.IS,
                    values: params.subsidiary
                }]
            });

            let saveSearchRun = saveSearch.run();
            let saveSearchRange = saveSearchRun.getRange({
                start: 0,
                end: 1000
            }); 

            for (let j = 0; j < saveSearchRange.length; j++)
            {
                let obj = {};
                obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                obj.baseCurrSubId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                resp.data.push(obj);
            }
        }
        catch (e)
        {
            resp.error = true;
            resp.message = `Exception details (getSubsidiary): ${JSON.stringify(e)}`;
            log.error(processName, resp.message);
        }
        return resp;
    }

    let getFeature = (params) => {

        const processName = `NS PE Get Localization Exchange Rate (UE) - getFeature`;

        let resp = { error: false, message: ``, data: [] };

        try
        {
            let saveSearch = search.create({
                type: `customrecord_ns_features`,
                columns: [{
                    name: `internalid`
                },
                {
                    name: `name`
                }],
                filters: [{
                    name: `isinactive`,
                    operator: search.Operator.IS,
                    values: false
                },
                {
                    name: `custrecord_ns_feature_subsidiary`,
                    operator: search.Operator.IS,
                    values: params.subsidiary
                },
                {
                    name: `internalid`,
                    operator: search.Operator.IS,
                    values: params.featureId
                }]
            });

            let saveSearchRun = saveSearch.run();
            let saveSearchRange = saveSearchRun.getRange({
                start: 0,
                end: 1000
            }); 

            for (let j = 0; j < saveSearchRange.length; j++)
            {
                let obj = {};
                obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                resp.data.push(obj);
            }
        }
        catch (e)
        {
            resp.error = true;
            resp.message = `Exception details (getFeature): ${JSON.stringify(e)}`;
            log.error(processName, resp.message);
        }
        return resp;
    }

    let getNsConfigTC = (params) => {

        const processName = `NS PE Get Localization Exchange Rate (UE) - getNsConfigTC`;

        let resp = { error: false, message: ``, data: [] };

        try
        {
            let saveSearch = search.create({
                type: `customrecord_ns_config_tc`,
                columns: [{
                    name: `internalid`
                },
                {
                    name: `custrecord_ns_tc_trans_compra`
                },
                {
                    name: `custrecord_ns_tc_trans_venta`
                },
                {
                    name: `custrecord_ns_tc_trans_ambas`
                }],
                filters: [{
                    name: `isinactive`,
                    operator: search.Operator.IS,
                    values: false
                },
                {
                    name: `custrecord_ns_tc_subsi`,
                    operator: search.Operator.IS,
                    values: params.subsidiary
                }]
            });

            let saveSearchRun = saveSearch.run();
            let saveSearchRange = saveSearchRun.getRange({
                start: 0,
                end: 1000
            }); 

            for (let j = 0; j < saveSearchRange.length; j++)
            {
                let obj = {};
                obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                obj.transCompra = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                obj.transVenta = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                obj.transAmbas = saveSearchRange[j].getValue(saveSearchRun.columns[3]);
                resp.data.push(obj);
            }
        }
        catch (e)
        {
            resp.error = true;
            resp.message = `Exception details (getNsConfigTC): ${JSON.stringify(e)}`;
            log.error(processName, resp.message);
        }
        return resp;
    }

    let getNsTC = (params) => {

        const processName = `NS PE Get Localization Exchange Rate (UE) - getNsTC`;

        let resp = { error: false, message: ``, data: [] };

        try
        {
            let saveSearch = search.create({
                type: `customrecord_ns_tipo_cambio`,
                columns: [{
                    name: `internalid`
                },
                {
                    name: `custrecord_ns_tc_venta`
                },
                {
                    name: `custrecord_ns_tc_compra`
                }],
                filters: [{
                    name: `isinactive`,
                    operator: search.Operator.IS,
                    values: false
                },
                {
                    name: `custrecord_ns_tc_fecha`,
                    operator: search.Operator.ON,
                    values: format.format({value: params.trandate, type: format.Type.DATE})
                }]
            });

            let saveSearchRun = saveSearch.run();
            let saveSearchRange = saveSearchRun.getRange({
                start: 0,
                end: 1000
            }); 

            for (let j = 0; j < saveSearchRange.length; j++)
            {
                let obj = {};
                obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                obj.tcVenta = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                obj.tcCompra = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                resp.data.push(obj);
            }
        }
        catch (e)
        {
            resp.error = true;
            resp.message = `Exception details (getNsTC): ${JSON.stringify(e)}`;
            log.error(processName, resp.message);
        }
        return resp;
    }

    let getNsTipoTC = () => {

        const processName = `NS PE Get Localization Exchange Rate (UE) - getNsTipoTC`;

        let resp = { error: false, message: ``, data: [] };

        try
        {
            let saveSearch = search.create({
                type: `customrecord_ns_tipos_tc`,
                columns: [{
                    name: `internalid`
                },
                {
                    name: `name`
                }],
                filters: [{
                    name: `isinactive`,
                    operator: search.Operator.IS,
                    values: false
                }]
            });

            let saveSearchRun = saveSearch.run();
            let saveSearchRange = saveSearchRun.getRange({
                start: 0,
                end: 1000
            }); 

            for (let j = 0; j < saveSearchRange.length; j++)
            {
                let obj = {};
                obj.typeTcId = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                //obj.typeTcId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                resp.data.push(obj);
            }
        }
        catch (e)
        {
            resp.error = true;
            resp.message = `Exception details (getNsTipoTC): ${JSON.stringify(e)}`;
            log.error(processName, resp.message);
        }
        return resp;
    }

    let getNsConfigTCSublist = () => {

        const processName = `NS PE Get Localization Exchange Rate (UE) - getNsConfigTCSublist`;

        let resp = { error: false, message: ``, data: [] };

        try
        {
            let saveSearch = search.create({
                type: `customrecord_ns_config_tc_sub`,
                columns: [{
                    name: `internalid`
                },
                {
                    name: `custrecord_ns_config_tc_sub_trans`
                },
                {
                    name: `custrecord_ns_config_tc_sub_sublist_id`
                },
                {
                    name: `custrecord_ns_config_tc_sub_f_date_id`
                },
                {
                    name: `custrecord_ns_config_tc_sub_f_curr_id`
                },
                {
                    name: `custrecord_ns_config_tc_sub_f_exc_rat_id`
                }],
                filters: [{
                    name: `isinactive`,
                    operator: search.Operator.IS,
                    values: false
                }]
            });

            let saveSearchRun = saveSearch.run();
            let saveSearchRange = saveSearchRun.getRange({
                start: 0,
                end: 1000
            }); 

            for (let j = 0; j < saveSearchRange.length; j++)
            {
                let obj = {};
                obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                obj.transType = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                obj.sublistId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                obj.dateFieldId = saveSearchRange[j].getValue(saveSearchRun.columns[3]);
                obj.currencyFieldId = saveSearchRange[j].getValue(saveSearchRun.columns[4]);
                obj.exchRateFieldId = saveSearchRange[j].getValue(saveSearchRun.columns[5]);
                resp.data.push(obj);
            }
        }
        catch (e)
        {
            resp.error = true;
            resp.message = `Exception details (getNsConfigTCSublist): ${JSON.stringify(e)}`;
            log.error(processName, resp.message);
        }
        return resp;
    }

    let validarFeature = (subsidiary, idFeature) => {

            try {

                if (subsidiary == null || subsidiary == '')
                    return false;

                var filtros = new Array();
                filtros[0] = search.createFilter({
                    name: 'isinactive',
                    operator: 'is',
                    values: ['F']
                });
                filtros[1] = search.createFilter({
                    name: 'internalid',
                    operator: 'is',
                    values: idFeature
                });
                filtros[2] = search.createFilter({
                    name: 'custrecord_ns_feature_subsidiary',
                    operator: 'anyof',
                    values: subsidiary
                });
                var searchFeatures = search.create({
                    type: "customrecord_ns_features",
                    filters: filtros,
                    columns: ['internalid']
                });
                resultSearchFeatures = searchFeatures.run().getRange({
                    start: 0,
                    end: 10
                });
                if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
                    return true;
                }

            } catch (e) {
                log.error('NS - Error - validarFeature', e);
            }

            return false;

        }

    return {
        beforeLoad: beforeLoad,
        beforeSubmit: beforeSubmit
    };
    
});