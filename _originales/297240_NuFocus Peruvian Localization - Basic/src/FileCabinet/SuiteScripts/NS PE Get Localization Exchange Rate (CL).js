/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
/*
 *  Author: Partnersly SA
 *  Date: December 2022
 *  Details: Script encargado de obtener y setear el tipo de cambio de localización en la transacción en caso de  aplicar (en tiempo real).
 */
define([`N/runtime`, `N/search`, `N/format`, `N/ui/dialog`, 'N/error', './NS_Library_CreateNumberER.js', './NF - Tax Group Manager/NF_Library_TaxGroupManager.Clnt',
        './ns_library_ple_transac_eeff.js', 'N/log', 'N/query'],

    function (runtime, search, format, dialog, error, createNumberER, TaxGroupManager_Client, libraryReportEEFF, log, query) {
        var name = '';
        var recordType = '';
        var transaccion;
        //INDICADOR DE USO DE TIPO DE CAMBIO COMPRA
        var tcCompra = false;
        //INDICADOR DE USO DE TIPO DE CAMBIO VENTA
        var tcVenta = false;
        //INDICADOR DE USO DE TIPO DE CAMBIO AMBAS
        var tcAmbas = false;
        /**
         * Function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @since 2015.2
         */
        let pageInit = (scriptContext) => {
            const processName = `NS PE Get Localization Exchange Rate (CL) - pageInit`;
            try {
                //TaxGroupManager_Client.onLoadPage(scriptContext);

                const currentRecord = scriptContext.currentRecord;
                const currScript = runtime.getCurrentScript();
                const recId = currentRecord.id;
                const recType = currentRecord.type;
                transaccion = currentRecord.type;
                // FEATURE DE SUBSIDIARIA
                let featureSubsidiary = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });
                //INICIALMENTE SE OCULTA Y SE QUITA OBLIGATORIEDAD EL CAMPO DE TIPO DE TC
                //nlapiSetFieldVisibility(`custbody_ns_tipo_tc`, false);
                //nlapiSetFieldMandatory(`custbody_ns_tipo_tc`, false);

                //LOCALIZATION EXCHANGE RATE FEATURE ID
                let featureId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_cl_1`);

                //SUBSIDIARY BASE CURRENCY ID
                const baseCurrSubId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_cl_2`);

                //LA MONEDA DE LA TRANSACCION DEBE SER IGUAL AL PARAMETRO CONFIGURADO (USD)
                const transCurrencyId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_cl_3`);

                //IDENTIFICADOR NUMERICO DE TRANSACCION NETSUITE
                const ntype = currentRecord.getValue({
                    fieldId: `ntype`
                });

                //SUBSIDIARY
                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var subsidiary = currentRecord.getValue({
                        fieldId: `subsidiary`
                    });
                } else {
                    var subsidiary = 1;
                }

                //INDICADOR DE FEATURE ACTIVO
                let featureActivo = false;

                //INDICADOR DE QUE MONEDA BASE DE LA SUBSIDIARIA ES IGUAL AL VALOR INDICADO POR PARAMETRO (SOLES)
                let baseCurrency = false;

                //INDICADOR DE USO DE TIPO DE CAMBIO COMPRA
                //let tcCompra = false;

                //INDICADOR DE USO DE TIPO DE CAMBIO VENTA
                //let tcVenta = false;

                //INDICADOR DE USO DE TIPO DE CAMBIO AMBAS
                //let tcAmbas = false;

                log.debug(processName, `75. recId: ${recId} - recType: ${recType} - ntype: ${ntype} - subsidiary: ${subsidiary}`);


                if (!isEmpty(subsidiary)) {
                    if (isEmpty(featureId))
                        featureId = 9;

                    let params = {
                        subsidiary: subsidiary,
                        featureId: featureId
                    };
                    log.debug(processName, `86. params: ${JSON.stringify(params)}`);

                    let resultGetFeature = getFeature(params);
                    log.debug(processName, `89. resultGetFeature: ${JSON.stringify(resultGetFeature)}`);

                    if (!resultGetFeature.error) {
                        //SI SE ENCUENTRA INFORMACION ES PORQUE EL FEATURE ESTA ACTIVO PARA LA SUBSIDIARIA DE LA TRANSACCION
                        if (resultGetFeature.data.length > 0) {
                            featureActivo = true;

                            let resultGetSubsidiary = getSubsidiary(params);
                            log.debug(processName, `99. resultGetSubsidiary: ${JSON.stringify(resultGetSubsidiary)}`);

                            if (!resultGetSubsidiary.error) {
                                if (resultGetSubsidiary.data.length > 0) {
                                    const subsidiaryData = resultGetSubsidiary.data[0];

                                    //SI LA MONEDA BASE DE LA SUBSIDIARIA DE LA TRANSACCION ES IGUAL AL PARAMETRO CONFIGURADO (SOLES)
                                    if (subsidiaryData.baseCurrSubId == baseCurrSubId) {
                                        baseCurrency = true;

                                        let resultGetNsConfigTC = getNsConfigTC(params);
                                        log.debug(processName, `113. ntype: ${ntype} - resultGetNsConfigTC: ${JSON.stringify(resultGetNsConfigTC)}`);

                                        if (!resultGetNsConfigTC.error) {
                                            if (resultGetNsConfigTC.data.length > 0) {
                                                const NsConfigTC = resultGetNsConfigTC.data[0];
                                                let transCompraArray = [];
                                                let transVentaArray = [];
                                                let transAmbasArray = [];

                                                //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC DE COMPRA
                                                if (!isEmpty(NsConfigTC.transCompra)) {
                                                    transCompraArray = NsConfigTC.transCompra.split(`,`);
                                                    log.debug(processName, `128. transCompraArray: ${JSON.stringify(transCompraArray)}`);
                                                    if (transCompraArray.length > 0) {
                                                        let resultFilter = transCompraArray.filter(element => (element == ntype));
                                                        if (resultFilter.length > 0) {
                                                            tcCompra = true;
                                                        }
                                                    }
                                                }

                                                //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC DE VENTA
                                                if (!isEmpty(NsConfigTC.transVenta)) {
                                                    transVentaArray = NsConfigTC.transVenta.split(`,`);
                                                    log.debug(processName, `143. transVentaArray: ${JSON.stringify(transVentaArray)}`);
                                                    if (transVentaArray.length > 0) {
                                                        let resultFilter = transVentaArray.filter(element => (element == ntype));
                                                        if (resultFilter.length > 0) {
                                                            tcVenta = true;
                                                        }
                                                    }
                                                }

                                                //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC AMBOS
                                                if (!isEmpty(NsConfigTC.transAmbas)) {
                                                    transAmbasArray = NsConfigTC.transAmbas.split(`,`);
                                                    log.debug(processName, `158. transAmbasArray: ${JSON.stringify(transAmbasArray)}`);
                                                    if (transAmbasArray.length > 0) {
                                                        let resultFilter = transAmbasArray.filter(element => (element == ntype));
                                                        if (resultFilter.length > 0) {
                                                            tcAmbas = true;
                                                        }
                                                    }
                                                }

                                                log.debug(processName, `169. tcCompra: ${tcCompra} - tcVenta: ${tcVenta} - tcAmbas: ${tcAmbas}`);

                                                //TRANDATE
                                                const trandate = currentRecord.getValue({
                                                    fieldId: `trandate`
                                                });

                                                if (!isEmpty(trandate)) {
                                                    let fieldIdCurrency = `currency`;

                                                    if (recType == `expensereport`)
                                                        fieldIdCurrency = `expensereportcurrency`;

                                                    //CURRENCY
                                                    const currency = currentRecord.getValue({
                                                        fieldId: fieldIdCurrency
                                                    });

                                                    if (!isEmpty(currency)) {
                                                        //CURRENCY CURRENT = CURRENCY PARAM
                                                        if (currency == transCurrencyId) {
                                                            params = {
                                                                subsidiary: subsidiary,
                                                                trandate: trandate,
                                                                featureId: featureId,
                                                                baseCurrSubId: baseCurrSubId,
                                                                transCurrencyId: transCurrencyId
                                                            };
                                                            log.debug(processName, `200. params: ${JSON.stringify(params)}`);

                                                            let resultGetNsTC = getNsTC(params);
                                                            log.debug(processName, `203. resultGetNsTC: ${JSON.stringify(resultGetNsTC)}`);

                                                            if (!resultGetNsTC.error) {
                                                                if (resultGetNsTC.data.length > 0) {
                                                                    if (tcCompra) {
                                                                        log.debug(processName, `211. Usar TC Compra: ${resultGetNsTC.data[0].tcCompra}.`);

                                                                        let fieldIdExchangeRate = `exchangerate`;

                                                                        if (recType == `expensereport`)
                                                                            fieldIdExchangeRate = `expensereportexchangerate`;

                                                                        currentRecord.setValue({
                                                                            fieldId: fieldIdExchangeRate,
                                                                            value: resultGetNsTC.data[0].tcCompra,
                                                                            ignoreFieldChange: true
                                                                        });
                                                                    } else {
                                                                        if (tcVenta) {
                                                                            let fieldIdExchangeRate = `exchangerate`;

                                                                            if (recType == `expensereport`)
                                                                                fieldIdExchangeRate = `expensereportexchangerate`;

                                                                            log.debug(processName, `223. Usar TC Venta: ${resultGetNsTC.data[0].tcVenta}.`);
                                                                            currentRecord.setValue({
                                                                                fieldId: fieldIdExchangeRate,
                                                                                value: resultGetNsTC.data[0].tcVenta,
                                                                                ignoreFieldChange: true
                                                                            });
                                                                        } else {
                                                                            if (tcAmbas) {
                                                                                log.debug(processName, `234. Usar TC a selección del usuario (Compra o Venta)`);
                                                                                nlapiSetFieldVisibility(`custbody_ns_tipo_tc`, true);
                                                                                nlapiSetFieldMandatory(`custbody_ns_tipo_tc`, true);

                                                                                let typeER = currentRecord.getValue({
                                                                                    fieldId: `custbody_ns_tipo_tc`
                                                                                });
                                                                                log.debug(processName, `241. typeER: ${typeER}`);
                                                                                if (!isEmpty(typeER)) {
                                                                                    let typeERCompra = null;
                                                                                    let typeERVenta = null;

                                                                                    let resultTNsTipoTC = getNsTipoTC();
                                                                                    log.debug(processName, `248. resultTNsTipoTC: ${JSON.stringify(resultTNsTipoTC)}`);

                                                                                    if (!resultTNsTipoTC.error) {
                                                                                        if (resultTNsTipoTC.data.length > 0) {
                                                                                            let resultFilterCompra = resultTNsTipoTC.data.filter(element => (element.typeTcId == 1));

                                                                                            if (resultFilterCompra.length > 0) {
                                                                                                typeERCompra = resultFilterCompra[0].typeTcId;
                                                                                                log.debug(processName, `259. typeERCompra: ${typeERCompra}`);

                                                                                                let resultFilterVenta = resultTNsTipoTC.data.filter(element => (element.typeTcId == 2));

                                                                                                if (resultFilterVenta.length > 0) {
                                                                                                    typeERVenta = resultFilterVenta[0].typeTcId;
                                                                                                    log.debug(processName, `266. typeERVenta: ${typeERVenta}`);

                                                                                                    if (typeER == typeERCompra) {
                                                                                                        auxValue = resultGetNsTC.data[0].tcCompra;
                                                                                                    } else {
                                                                                                        if (typeER == typeERVenta) {
                                                                                                            auxValue = resultGetNsTC.data[0].tcVenta;
                                                                                                        }
                                                                                                    }
                                                                                                    log.debug(processName, `279. auxValue: ${auxValue}`);

                                                                                                    if (!isEmpty(auxValue)) {
                                                                                                        let fieldIdExchangeRate = `exchangerate`;

                                                                                                        if (recType == `expensereport`)
                                                                                                            fieldIdExchangeRate = `expensereportexchangerate`;

                                                                                                        currentRecord.setValue({
                                                                                                            fieldId: fieldIdExchangeRate,
                                                                                                            value: auxValue,
                                                                                                            ignoreFieldChange: true
                                                                                                        });
                                                                                                    }
                                                                                                } else {
                                                                                                    log.error(processName, `292. Error no se encontró registro de "NS Tipo TC" de centa con ID: 2.`);
                                                                                                }
                                                                                            } else {
                                                                                                log.error(processName, `297. Error no se encontró registro de "NS Tipo TC" de compra con ID: 1.`);
                                                                                            }
                                                                                        } else {
                                                                                            log.error(processName, `302. No se encontró información en registro personalizado "NS Tipo TC".`);
                                                                                        }
                                                                                    } else {
                                                                                        log.error(processName, `307. Ocurrio un error al consultar información sobre registro personalizado "NS Tipo TC" Detalle: ${resultTNsTipoTC.message}.`);
                                                                                    }
                                                                                }
                                                                            }
                                                                        }
                                                                    }
                                                                } else {
                                                                    log.error(processName, `316. No se encontró información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate}.`);
                                                                }
                                                            } else {
                                                                log.error(processName, `321. Ocurrio un error al consultar información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate} - Detalle: ${resultGetNsTC.message}.`);
                                                            }
                                                        } else {
                                                            log.error(processName, `326. No se ejecuta busqueda de tipo de cambio porque la moneda seleccionada no es "USD"`);
                                                        }
                                                    } else {
                                                        log.error(processName, `331. No se encontró campo "Currency" en la transacción actual`);
                                                    }
                                                } else {
                                                    log.error(processName, `336. No se encontró campo "Trandate" en la transacción actual`);
                                                }
                                            } else {
                                                log.error(processName, `341. No se encontró información sobre registro personalizado "NS Configuración TC" con subsidiary ID: ${subsidiary}.`);
                                            }
                                        } else {
                                            log.error(processName, `346. Ocurrio un error al consultar información sobre registro personalizado "NS Configuración TC" con subsidiary ID: ${subsidiary} - Detalle: ${resultGetNsConfigTC.message}.`);
                                        }
                                    }
                                } else {
                                    log.error(processName, `352. No se encontró información sobre registro "Subsidiary" con ID: ${subsidiary}`);
                                }
                            } else {
                                log.error(processName, `357. Ocurrio un error al consultar información sobre registro "Subsidiary" con ID: ${subsidiary} - Detalle: ${resultGetSubsidiary.message}`);
                            }
                        } else {
                            log.error(processName, `362. No se encontró información sobre registro personalizado "NS PE Features" con feature ID: ${featureId}.`);
                        }
                    } else {
                        log.error(processName, `367. Ocurrio un error al consultar información sobre registro personalizado "NS PE Features" con feature ID: ${featureId} - Detalle: ${resultGetFeature.message}.`);
                    }
                } else {
                    log.error(processName, `372. No se encontró campo "Subsidiary" en la transacción actual`);
                }

                log.debug(processName, `375. featureActivo: ${featureActivo}`);

                //SI EL FEATURE ESTA ACTIVO SE AVANZA CON VALIDACION A NIVEL DE LINEA EN CASO DE APLICAR
                if (featureActivo) {
                    log.debug(processName, `380. ntype: ${ntype} - scriptContext: ${JSON.stringify(scriptContext)}`);

                    if (!isEmpty(ntype)) {
                        let resultConfigTCSublist = getNsConfigTCSublist();
                        log.debug(processName, `385. resultConfigTCSublist: ${JSON.stringify(resultConfigTCSublist)}`);

                        if (!resultConfigTCSublist.error) {
                            if (resultConfigTCSublist.data.length > 0) {
                                //SE VALIDA SI EXISTE CONFIGURACION PARA LA TRANSACCION ACTUAL
                                let resultFilter = resultConfigTCSublist.data.filter(element => (element.transType == ntype));
                                log.debug(processName, `393. resultFilter: ${JSON.stringify(resultFilter)}`);

                                if (resultFilter.length > 0) {
                                    for (let i = 0; i < resultFilter.length; i++) {
                                        let elementSublistQty = currentRecord.getLineCount({
                                            sublistId: resultFilter[i].sublistId
                                        });

                                        log.debug(processName, `403. Configuracion con ID: ${resultFilter[i].id} - elementSublistQty: ${elementSublistQty}`);

                                        for (let j = 0; j < elementSublistQty; j++) {
                                            const trandate = currentRecord.getSublistValue({
                                                sublistId: resultFilter[i].sublistId,
                                                fieldId: resultFilter[i].dateFieldId,
                                                line: j
                                            });

                                            log.debug(processName, `413. Configuracion con ID: ${resultFilter[i].id} - Indice J: ${j} - trandate: ${trandate}`);

                                            if (!isEmpty(trandate)) {
                                                let currencyTransac = null;
                                                let calculateLine = true;

                                                //CURRENCY
                                                const currency = currentRecord.getSublistValue({
                                                    sublistId: resultFilter[i].sublistId,
                                                    fieldId: resultFilter[i].currencyFieldId,
                                                    line: j
                                                });

                                                if (recType == `expensereport`) {
                                                    //CURRENCY
                                                    currencyTransac = currentRecord.getValue({
                                                        fieldId: `expensereportcurrency`
                                                    });

                                                    if (currency == transCurrencyId && currencyTransac == transCurrencyId)
                                                        calculateLine = false;
                                                }

                                                log.debug(processName, `424. Configuracion con ID: ${resultFilter[i].id} - Indice J: ${j} - currency: ${currency} - calculateLine: ${calculateLine}`);

                                                if (calculateLine) {
                                                    if (!isEmpty(currency)) {
                                                        //CURRENCY CURRENT = CURRENCY PARAM
                                                        if (currency == transCurrencyId) {
                                                            let params = {
                                                                trandate: trandate,
                                                            };
                                                            log.debug(processName, `434. params: ${JSON.stringify(params)}`);

                                                            //SI LA MONEDA BASE DE LA SUBSIDIARIA DE LA TRANSACCION ES IGUAL AL PARAMETRO CONFIGURADO
                                                            if (baseCurrency) {
                                                                //SI SE ENCUENTRA INFORMACION ES PORQUE EL FEATURE ESTA ACTIVO PARA LA SUBSIDIARIA DE LA TRANSACCION
                                                                if (featureActivo) {
                                                                    let resultGetNsTC = getNsTC(params);
                                                                    log.debug(processName, `443. resultGetNsTC: ${JSON.stringify(resultGetNsTC)}`);

                                                                    if (!resultGetNsTC.error) {
                                                                        if (resultGetNsTC.data.length > 0) {
                                                                            if (tcCompra) {
                                                                                log.debug(processName, `451. Usar TC Compra: ${resultGetNsTC.data[0].tcCompra}.`);

                                                                                currentRecord.selectLine({
                                                                                    sublistId: resultFilter[i].sublistId,
                                                                                    line: j
                                                                                });

                                                                                currentRecord.setCurrentSublistValue({
                                                                                    sublistId: resultFilter[i].sublistId,
                                                                                    fieldId: resultFilter[i].exchRateFieldId,
                                                                                    value: resultGetNsTC.data[0].tcCompra,
                                                                                    ignoreFieldChange: true
                                                                                });

                                                                                currentRecord.commitLine({
                                                                                    sublistId: resultFilter[i].sublistId
                                                                                });
                                                                            } else {
                                                                                if (tcVenta) {
                                                                                    log.debug(processName, `473. Usar TC Venta: ${resultGetNsTC.data[0].tcVenta}.`);

                                                                                    currentRecord.selectLine({
                                                                                        sublistId: resultFilter[i].sublistId,
                                                                                        line: j
                                                                                    });

                                                                                    currentRecord.setCurrentSublistValue({
                                                                                        sublistId: resultFilter[i].sublistId,
                                                                                        fieldId: resultFilter[i].exchRateFieldId,
                                                                                        value: resultGetNsTC.data[0].tcVenta,
                                                                                        ignoreFieldChange: true
                                                                                    });

                                                                                    currentRecord.commitLine({
                                                                                        sublistId: resultFilter[i].sublistId
                                                                                    });
                                                                                }
                                                                            }
                                                                        } else {
                                                                            log.error(processName, `495. No se encontró información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate}.`);
                                                                        }
                                                                    } else {
                                                                        log.error(processName, `500. Ocurrio un error al consultar información sobre registro personalizado "NS Tipo de Cambio" con trandate: ${trandate} - Detalle: ${resultGetNsTC.message}.`);
                                                                    }
                                                                } else {
                                                                    log.error(processName, `505. No se encontró información sobre registro personalizado "NS PE Features" con feature ID: ${featureId} - Subsidiary ID: ${subsidiary}.`);
                                                                }
                                                            }
                                                        } else {
                                                            log.error(processName, `511. No se ejecuta busqueda de tipo de cambio porque la moneda seleccionada no es "USD"`);
                                                        }
                                                    } else {
                                                        log.error(processName, `516. No se encontró campo "Currency" en la transacción actual`);
                                                    }
                                                }
                                            } else {
                                                log.error(processName, `521. No se encontró campo "Trandate" en la transacción actual`);
                                            }
                                        }//END FOR SUBLIST FIELDS
                                    }//END FOR CONFIGURATION "NS CONFIGURACION TC SUBLIST"
                                } else {
                                    log.error(processName, `528. No se encontró información en el registro personalizado "NS Configuracion TC Sublist" para la transacción actual - recType: ${recType} - ntype: ${ntype}.`)
                                }
                            } else {
                                log.error(processName, `533. No se encontró información en el registro personalizado "NS Configuracion TC Sublist".`);
                            }
                        } else {
                            log.error(processName, `538. Error al obtener información del registro personalizado "NS Configuracion TC Sublist" - Detalle: ${resultConfigTCSublist.message}.`);
                        }
                    }
                }


            } catch (e) {
                log.error(processName, `Excepción en función pageInit - Detalles: ${JSON.stringify(e)}`);
            }
        }

        /**
         * Function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @since 2015.2
         */
        let fieldChanged = (scriptContext) => {
            const processName = `NS PE Get Localization Exchange Rate (CL) - fieldChanged`;
            const currentRecord = scriptContext.currentRecord;
            console.log('scriptContext.fieldId CL', scriptContext.fieldId)
            var subsidiary = currentRecord.getValue({
                fieldId: 'subsidiary'
            });

            if (currentRecord.type != `customrecord_ns_fact_negociable`) {
                TaxGroupManager_Client.updateItemLine(scriptContext);
                libraryReportEEFF.filtrarByFieldChanged(scriptContext);
            }
        }

        /**
         * Function to be executed when
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         *
         * @since 2015.2
         */
        function postSourcing(scriptContext) {
            const processName = `NS PE Get Localization Exchange Rate (CL) - fieldChanged`;
            const currentRecord = scriptContext.currentRecord;
            var subsidiary = currentRecord.getValue({
                fieldId: 'subsidiary'
            });

            var fieldId = scriptContext.fieldId;
            if (fieldId == 'currency' && subsidiary != '' && currentRecord.getText('currency') == 'US Dollar') {
                var trandate = currentRecord.getValue('trandate')
                var params = {
                    trandate: trandate,
                    subsidiary: subsidiary
                };
                var valoresTransac = getNsConfigTC(params)
                console.log('valoresTransac', valoresTransac)
                if (valoresTransac.data.length != 0) {
                    var transCompra = valoresTransac.data[0].transCompra.split(',')
                    var transVenta = valoresTransac.data[0].transVenta.split(',')
                    var ntype = currentRecord.getValue({
                        fieldId: `ntype`
                    });
                    var valoresTC = getNsTC(params);
                    console.log('valoresTC', valoresTC)
                    if (valoresTC.data.length > 0 && transCompra.length > 0 && transVenta.length > 0) {
                        if (transCompra.includes(ntype)) {
                            console.log('valoresTC.data[0].tcCompra', valoresTC.data[0].tcCompra)
                            currentRecord.setValue({
                                fieldId: 'exchangerate',
                                value: valoresTC.data[0].tcCompra,
                                ignoreFieldChange: true
                            });
                        } else if (transVenta.includes(ntype)) {
                            console.log('valoresTC.data[0].tcVenta', valoresTC.data[0].tcVenta)
                            currentRecord.setValue({
                                fieldId: 'exchangerate',
                                value: valoresTC.data[0].tcVenta,
                                ignoreFieldChange: true
                            });
                        }
                    }
                }
            }
        }

        /**
         * Validation function to be executed when record is saved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @returns {boolean} Return true if record is valid
         *
         * @since 2015.2
         */
        function saveRecord(scriptContext) {

            const processName = `NS PE Get Localization Exchange Rate (CL) - saveRecord`;

            const currentRecord = scriptContext.currentRecord;
            const currScript = runtime.getCurrentScript();
            const recId = currentRecord.id;
            const recType = currentRecord.type;

            log.debug(processName, `1175. scriptContext.fieldId: ${scriptContext.fieldId} - scriptContext: ${JSON.stringify(scriptContext)}`);
            const subsidiary = currentRecord.getValue({
                fieldId: `subsidiary`
            });

            if (!isEmpty(subsidiary)) {
                //TRANDATE
                const trandate = currentRecord.getValue({
                    fieldId: `trandate`
                });

                if (!isEmpty(trandate)) {
                    let fieldIdCurrency = `currency`;

                    if (recType == `expensereport`)
                        fieldIdCurrency = `expensereportcurrency`;

                    //CURRENCY
                    const currency = currentRecord.getValue({
                        fieldId: fieldIdCurrency
                    });

                    if (!isEmpty(currency)) {
                        //LA MONEDA DE LA TRANSACCION DEBE SER IGUAL AL PARAMETRO CONFIGURADO (USD)
                        const transCurrencyId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_cl_3`);

                        //CURRENCY CURRENT = CURRENCY PARAM
                        if (currency == transCurrencyId) {
                            //LOCALIZATION EXCHANGE RATE FEATURE ID
                            let featureId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_cl_1`);
                            //SUBSIDIARY BASE CURRENCY ID
                            const baseCurrSubId = currScript.getParameter(`custscript_ns_pe_get_loc_exch_rate_cl_2`);

                            if (isEmpty(featureId))
                                featureId = 9;

                            let params = {
                                subsidiary: subsidiary,
                                trandate: trandate,
                                featureId: featureId,
                                baseCurrSubId: baseCurrSubId,
                                transCurrencyId: transCurrencyId
                            };
                            log.debug(processName, `1222. params: ${JSON.stringify(params)}`);

                            let resultGetSubsidiary = getSubsidiary(params);
                            log.debug(processName, `1225. resultGetSubsidiary: ${JSON.stringify(resultGetSubsidiary)}`);

                            if (!resultGetSubsidiary.error) {
                                if (resultGetSubsidiary.data.length > 0) {
                                    const subsidiaryData = resultGetSubsidiary.data[0];

                                    //SI LA MONEDA BASE DE LA SUBSIDIARIA DE LA TRANSACCION ES IGUAL AL PARAMETRO CONFIGURADO
                                    if (subsidiaryData.baseCurrSubId == baseCurrSubId) {
                                        let resultGetFeature = getFeature(params);
                                        log.debug(processName, `1237. resultGetFeature: ${JSON.stringify(resultGetFeature)}`);

                                        if (!resultGetFeature.error) {
                                            //SI SE ENCUENTRA INFORMACION ES PORQUE EL FEATURE ESTA ACTIVO PARA LA SUBSIDIARIA DE LA TRANSACCION
                                            if (resultGetFeature.data.length > 0) {
                                                const ntype = currentRecord.getValue({
                                                    fieldId: `ntype`
                                                });

                                                let resultGetNsConfigTC = getNsConfigTC(params);
                                                log.debug(processName, `1249. ntype: ${ntype} - resultGetNsConfigTC: ${JSON.stringify(resultGetNsConfigTC)}`);
                                                if (!resultGetNsConfigTC.error) {
                                                    if (resultGetNsConfigTC.data.length > 0) {
                                                        const NsConfigTC = resultGetNsConfigTC.data[0];
                                                        let tcAmbas = false;
                                                        let transAmbasArray = [];

                                                        //SE VALIDA SI TRANSACCION ACTUAL ESTA CONFIGURADA PARA OPERAR CON TC AMBOS
                                                        if (!isEmpty(NsConfigTC.transAmbas)) {
                                                            transAmbasArray = NsConfigTC.transAmbas.split(`,`);
                                                            log.debug(processName, `1262. transAmbasArray: ${JSON.stringify(transAmbasArray)}`);
                                                            if (transAmbasArray.length > 0) {
                                                                let resultFilter = transAmbasArray.filter(element => (element == ntype));
                                                                if (resultFilter.length > 0) {
                                                                    tcAmbas = true;
                                                                }
                                                            }
                                                        }

                                                        if (tcAmbas) {
                                                            let typeER = currentRecord.getValue({
                                                                fieldId: `custbody_ns_tipo_tc`
                                                            });

                                                            let typeERLabel = nlapiGetFieldLabel(`custbody_ns_tipo_tc`);

                                                            log.debug(processName, `1281. typeER: ${typeER}`);

                                                            if (isEmpty(typeER)) {
                                                                /*let myMsg = {
                                                                    title: `INFORMATION`,
                                                                    message: `Debe completar campo "${typeERLabel}".`,
                                                                };

                                                                dialog.alert(myMsg);*/

                                                                return true;
                                                            }
                                                        }
                                                    } else {
                                                        log.error(processName, `1298. No se encontró información sobre registro personalizado "NS Configuración TC" con subsidiary ID: ${subsidiary}.`);
                                                    }
                                                } else {
                                                    log.error(processName, `1303. Ocurrio un error al consultar información sobre registro personalizado "NS Configuración TC" con subsidiary ID: ${subsidiary} - Detalle: ${resultGetNsConfigTC.message}.`);
                                                }
                                            } else {
                                                log.error(processName, `1308. No se encontró información sobre registro personalizado "NS PE Features" con feature ID: ${featureId} - Subsidiary ID: ${subsidiary}.`);
                                            }
                                        } else {
                                            log.error(processName, `1313. Ocurrio un error al consultar información sobre registro personalizado "NS PE Features" con feature ID: ${featureId} - Detalle: ${resultGetSubsidiary.message}.`);
                                        }
                                    }
                                } else {
                                    log.error(processName, `1319. No se encontró información sobre registro "Subsidiary" con ID: ${subsidiary}`);
                                }
                            } else {
                                log.error(processName, `1324. Ocurrio un error al consultar información sobre registro "Subsidiary" con ID: ${subsidiary} - Detalle: ${resultGetSubsidiary.message}`);
                            }
                        } else {
                            log.error(processName, `1329. No se ejecuta validación de tipo de cambio porque la moneda seleccionada no es "USD"`);
                        }
                    } else {
                        log.error(processName, `1334. No se encontró campo "Currency" en la transacción actual`);
                    }
                } else {
                    log.error(processName, `1339. No se encontró campo "Trandate" en la transacción actual`);
                }
            } else {
                log.error(processName, `1344. No se encontró campo "Subsidiary" en la transacción actual`);
            }

            // return SuiteTaxClient.isThereTaxDetails(scriptContext);
            return true;
        }

        /**
         * Validation function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @returns {boolean} Return true if field is valid
         *
         * @since 2015.2
         */

        let validateField = (scriptContext) => {
            const processName = `NS PE Get Localization Exchange Rate (CL) - validateField`;
            try {
                libraryReportEEFF.filtrarByValidateField(scriptContext);
                return true;
            } catch (error) {
                log.error(processName, `Excepción en función validateField - Detalles: ` + error);
            }

        }

        let isEmpty = (value) => {

            if (value === ``) {
                return true;
            }

            if (value === null) {
                return true;
            }

            if (value === undefined) {
                return true;
            }

            if (value === `undefined`) {
                return true;
            }

            if (value === `null`) {
                return true;
            }

            return false;
        }

        /* let getSubsidiary = (params) => {
 
             const processName = `NS PE Get Localization Exchange Rate (UE) - getSubsidiary`;
 
             let resp = { error: false, message: ``, data: [] };
 
             try {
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
 
                 for (let j = 0; j < saveSearchRange.length; j++) {
                     let obj = {};
                     obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                     obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                     obj.baseCurrSubId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                     resp.data.push(obj);
                 }
             }
             catch (e) {
                 resp.error = true;
                 resp.message = `Exception details (getSubsidiary): ${JSON.stringify(e)}`;
                 log.error(processName, resp.message);
             }
             return resp;
         }*/
        //Cambio para Subsidiarias MM
        let getSubsidiary = (params) => {

            const processName = `NS PE Get Localization Exchange Rate (UE) - getSubsidiary`;

            let resp = {error: false, message: ``, data: []};

            // FEATURE DE SUBSIDIARIA
            let featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            try {
                if (featureSubsidiary || featureSubsidiary == 'T') {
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

                    for (let j = 0; j < saveSearchRange.length; j++) {
                        let obj = {};
                        obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                        obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                        obj.baseCurrSubId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                        resp.data.push(obj);
                    }

                } else {

                    let saveSearch = search.create({
                        type: 'currency',
                        columns: [{
                            name: 'internalid'
                        }, {
                            name: 'name'
                        }],
                        filters: [{
                            name: `symbol`,
                            operator: search.Operator.IS,
                            values: 'PEN'
                        }]
                    });

                    let saveSearchRun = saveSearch.run();
                    let saveSearchRange = saveSearchRun.getRange({
                        start: 0,
                        end: 1
                    });

                    for (let j = 0; j < saveSearchRange.length; j++) {
                        let obj = {};
                        obj.id = '1';
                        obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                        obj.baseCurrSubId = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                        resp.data.push(obj);
                    }

                }

            } catch (e) {
                resp.error = true;
                resp.message = `Exception details (getSubsidiary): ${JSON.stringify(e)}`;
                log.error(processName, resp.message);
            }
            return resp;
        }

        let getFeature = (params) => {

            const processName = `NS PE Get Localization Exchange Rate (UE) - getFeature`;

            let resp = {error: false, message: ``, data: []};

            try {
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

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                    resp.data.push(obj);
                }
            } catch (e) {
                resp.error = true;
                resp.message = `Exception details (getFeature): ${JSON.stringify(e)}`;
                log.error(processName, resp.message);
            }
            return resp;
        }

        let getNsConfigTC = (params) => {

            const processName = `NS PE Get Localization Exchange Rate (UE) - getNsConfigTC`;

            let resp = {error: false, message: ``, data: []};

            try {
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

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    obj.transCompra = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                    obj.transVenta = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                    obj.transAmbas = saveSearchRange[j].getValue(saveSearchRun.columns[3]);
                    resp.data.push(obj);
                }
            } catch (e) {
                resp.error = true;
                resp.message = `Exception details (getNsConfigTC): ${JSON.stringify(e)}`;
                log.error(processName, resp.message);
            }
            return resp;
        }

        let getNsTC = (params) => {

            const processName = `NS PE Get Localization Exchange Rate (UE) - getNsTC`;

            let resp = {error: false, message: ``, data: []};

            try {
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

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    obj.tcVenta = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                    obj.tcCompra = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                    resp.data.push(obj);
                }
            } catch (e) {
                resp.error = true;
                resp.message = `Exception details (getNsTC): ${JSON.stringify(e)}`;
                log.error(processName, resp.message);
            }
            return resp;
        }

        let getNsConfigTCSublist = () => {

            const processName = `NS PE Get Localization Exchange Rate (UE) - getNsConfigTCSublist`;

            let resp = {error: false, message: ``, data: []};

            try {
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

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    obj.transType = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                    obj.sublistId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                    obj.dateFieldId = saveSearchRange[j].getValue(saveSearchRun.columns[3]);
                    obj.currencyFieldId = saveSearchRange[j].getValue(saveSearchRun.columns[4]);
                    obj.exchRateFieldId = saveSearchRange[j].getValue(saveSearchRun.columns[5]);
                    resp.data.push(obj);
                }
            } catch (e) {
                resp.error = true;
                resp.message = `Exception details (getNsConfigTCSublist): ${JSON.stringify(e)}`;
                log.error(processName, resp.message);
            }
            return resp;
        }

        let getNsTipoTC = () => {

            const processName = `NS PE Get Localization Exchange Rate (UE) - getNsTipoTC`;

            let resp = {error: false, message: ``, data: []};

            try {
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

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.typeTcId = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    obj.name = saveSearchRange[j].getValue(saveSearchRun.columns[1]);
                    //obj.typeTcId = saveSearchRange[j].getValue(saveSearchRun.columns[2]);
                    resp.data.push(obj);
                }
            } catch (e) {
                resp.error = true;
                resp.message = `Exception details (getNsTipoTC): ${JSON.stringify(e)}`;
                log.error(processName, resp.message);
            }
            return resp;
        }

        function NumberER(scriptContext) {
            createNumberER.RunSuiteletCreateNumber(name, recordType, transaccion);
        }

        //function executeTaxDetails() {
        //  SuiteTaxClient.executeExpenseReportSuiteTax();
        //}

        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
            postSourcing: postSourcing,
            validateField: validateField,
            buttonfxn: NumberER,
            saveRecord: saveRecord,
        };

    });