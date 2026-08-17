/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/ui/serverWidget`, `N/runtime`, `N/search`, `N/record`],

    function (serverWidget, runtime, search, record) {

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

            const proceso = `PTLY - Letras PP Renov Refin (UE) - beforeLoad`;
            try {
                if (scriptContext.type == `create` || scriptContext.type == `edit`) {
                    log.audit(proceso, `INICIO - scriptContext: `);

                    let form = scriptContext.form;

                    form.clientScriptModulePath = `./PTLY - Letras PP Renov Refin (CL)`;

                    form.addButton({
                        id: `custpage_call_search`,
                        label: `Buscar Letras`,
                        functionName: `buscarLetras()`
                    });

                    form.addButton({
                        id: `custpage_call_cal`,
                        label: `Calcular Letra`,
                        functionName: `calcularLetras()`
                    });

                    form.addTab({
                        id: `custpage_tabletras`,
                        label: `Listado Letras`
                    });

                    form.addSubtab({
                        id: `custpage_subtabfacturas`,
                        label: `Letras`,
                        tab: `custpage_tabletras`
                    });

                    let custpage_idProcesoRenovacion = form.addField({
                        id: 'custpage_idprocrenovacion',
                        label: 'ID Proceso Renovacion',
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    let custpage_idProcesoRefinanciacion = form.addField({
                        id: `custpage_idprocrefinanciacion`,
                        label: `ID Proceso Refinanciacion`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    let sublistFacturas = form.addSublist({
                        id: `custpage_sublistletras`,
                        type: serverWidget.SublistType.INLINEEDITOR,
                        label: `Facturas1`,
                        tab: `custpage_subtabfacturas`
                    });

                    sublistFacturas.addField({
                        id: `custrecord_id`,
                        label: `ID`,
                        type: serverWidget.FieldType.INTEGER
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    sublistFacturas.addField({
                        id: `custrecord_checkbox`,
                        label: `SELECCIONAR`,
                        type: serverWidget.FieldType.CHECKBOX
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.ENTRY
                    });

                    sublistFacturas.addField({
                        id: `custrecord_tranid`,
                        label: `LETRA`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });//.isMandatory = true;

                    sublistFacturas.addField({
                        id: `custrecord_date`,
                        label: `FECHA`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    }).isMandatory = true;

                    sublistFacturas.addField({
                        id: `custrecord_duedate`,
                        label: `FECHA VENCIMIENTO`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_monto_letra`,
                        label: `MONTO LETRA`,
                        type: serverWidget.FieldType.CURRENCY
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_monto_disp`,
                        label: `MONTO DISPONIBLE`,
                        type: serverWidget.FieldType.CURRENCY
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_monto_ret`,
                        label: `MONTO RETENCION`,
                        type: serverWidget.FieldType.CURRENCY
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_letras`,
                        label: `LETRA(S) RELACIONADA(S)`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    });

                    sublistFacturas.addField({
                        id: `custrecord_recordtype`,
                        label: `RECTYPE`,
                        type: serverWidget.FieldType.TEXT
                    }).updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });

                    const dataParams = getParams();
                    log.audit(proceso, `159. dataParams: ${JSON.stringify(dataParams)}`);
                    if (!isEmpty(dataParams.idProcRenovacion))
                        custpage_idProcesoRenovacion.defaultValue = dataParams.idProcRenovacion;

                    if (!isEmpty(dataParams.idProcRefinanciacion))
                        custpage_idProcesoRefinanciacion.defaultValue = dataParams.idProcRefinanciacion;

                    log.audit(proceso, `FIN`);
                }
            }
            catch (e) {
                log.error(proceso, `Excepcion en beforeload - Detalles ${JSON.stringify(e)}`);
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
        function beforeSubmit(scriptContext) {

            const idSublistLetrasRT = `recmachcustrecord_ptly_letra_pp_ren_ref_d_rr_id`;
            const nameProcess = `beforeSubmit`;
            let arrayLetras = [];
            log.audit(nameProcess, `INICIO del proceso`);

            try {
                const recordTransac = scriptContext.newRecord;
                const idsND = recordTransac.getValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_nd_bkp`
                });
                const idProcRefinanciacion = recordTransac.getValue({
                    fieldId: `custpage_idprocrefinanciacion`
                });

                log.debug(nameProcess, `201. recordTransac: : ${JSON.stringify(recordTransac)}`);
                log.debug(nameProcess, `202. idsND: ${idsND} - idsND.length: ${idsND.length}`);
                log.debug(nameProcess, `203. idProcRefinanciacion: ${idProcRefinanciacion}`);

                if (!isEmpty(idsND) && idsND.length > 0) {
                    let data = loadND(idsND);
                    log.debug(nameProcess, `208. data: ${JSON.stringify(data)}`);

                    if (data.length > 0) {
                        let qtyLetraDetRT = recordTransac.getLineCount({
                            sublistId: idSublistLetrasRT
                        });
                        log.debug(nameProcess, `215. qtyLetraDetRT: ${qtyLetraDetRT}`);

                        for (let j = 0; j < qtyLetraDetRT; j++) {
                            let letraOrigen = recordTransac.getSublistValue({
                                sublistId: idSublistLetrasRT,
                                fieldId: `custrecord_ptly_letra_pp_ren_ref_let_ori`,
                                line: j
                            });

                            let result = arrayLetras.filter(element => element.letraOrigen == letraOrigen);

                            if (result == 0) {
                                let objeto = { indice: j, letraOrigen: letraOrigen, qty: 1, notaDebito: null };
                                arrayLetras.push(objeto);
                            }
                            else {
                                for (let n = 0; n < arrayLetras.length; n++) {
                                    if (arrayLetras[n].letraOrigen == letraOrigen) {
                                        let qtySum = parseInt(arrayLetras[n].qty) + parseInt(1);
                                        arrayLetras[n].qty = qtySum;
                                    }
                                }
                            }
                        }
                        log.debug(nameProcess, `244. arrayLetras: ${JSON.stringify(arrayLetras)}`);

                        if (arrayLetras.length > 0) {
                            for (let j = 0; j < qtyLetraDetRT; j++) {
                                let letraOrigen = recordTransac.getSublistValue({
                                    sublistId: idSublistLetrasRT,
                                    fieldId: `custrecord_ptly_letra_pp_ren_ref_let_ori`,
                                    line: j
                                });

                                let result = data.filter(element => element.idLetra == letraOrigen);
                                let result2 = arrayLetras.filter(element => element.letraOrigen == letraOrigen);
                                log.debug(nameProcess, `258. result: ${JSON.stringify(result)} - result2: ${JSON.stringify(result2)}`);

                                if (result.length > 0) {
                                    if (result2.length > 0) {
                                        let amount = 0.00;
                                        let amountND = 0.00;
                                        let arrayND = [];
                                        let arrayNDid = [];

                                        for (let k = 0; k < result.length; k++) {
                                            amount = parseFloat(result[k].amount, 10) + parseFloat(amount, 10);
                                            arrayND.push(result[k].tranid);
                                            arrayNDid.push(result[k].idND);
                                        }
                                        log.debug(nameProcess, `275. amount: ${amount} - arrayND: ${JSON.stringify(arrayND)}`);
                                        if (amount > 0) {
                                            amountND = parseFloat(amount, 10) / parseFloat(result2[0].qty, 10);

                                            recordTransac.setSublistValue({
                                                sublistId: idSublistLetrasRT,
                                                fieldId: `custrecord_ptly_letra_pp_ren_ref_d_nd_im`,
                                                value: amountND,
                                                line: j
                                            });

                                            let arrayNDAux = arrayND.filter((item, index) => {
                                                return arrayND.indexOf(item) === index;
                                            });

                                            recordTransac.setSublistValue({
                                                sublistId: idSublistLetrasRT,
                                                fieldId: `custrecord_ptly_letra_pp_ren_ref_d_nd_re`,
                                                value: arrayNDAux.toString(),
                                                line: j
                                            });

                                            recordTransac.setSublistValue({
                                                sublistId: idSublistLetrasRT,
                                                fieldId: `custrecord_ptly_letra_pp_ren_ref_d_nd_id`,
                                                value: arrayNDid,
                                                line: j
                                            });
                                        }

                                    }
                                }
                                else {
                                    recordTransac.setSublistValue({
                                        sublistId: idSublistLetrasRT,
                                        fieldId: `custrecord_ptly_letra_pp_ren_ref_d_nd_re`,
                                        value: ``,
                                        line: j
                                    });

                                    recordTransac.setSublistValue({
                                        sublistId: idSublistLetrasRT,
                                        fieldId: `custrecord_ptly_letra_pp_ren_ref_d_nd_id`,
                                        value: ``,
                                        line: j
                                    });
                                }
                            }
                        }
                    }
                }

            } catch (e) {
                log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
            }

            log.audit(nameProcess, `onAction - FIN del nameProcess`);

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

        let getParams = () => {

            let response = { error: false, mensaje: '', contextocrear: '', contextomodificar: '' };

            try {
                let currScript = runtime.getCurrentScript();
                response.idProcRenovacion = currScript.getParameter('custscript_ptly_letra_pp_rr_ue_1');
                response.idProcRefinanciacion = currScript.getParameter('custscript_ptly_letra_pp_rr_ue_2');
            } catch (e) {
                response.error = true;
                response.mensaje = "Netsuite Error - Excepción: " + e.message;
            }

            return response;
        }


        let loadND = (arrayND) => {

            log.debug(`399`, `arrayND: ${JSON.stringify(arrayND)}`);

            let arrayLetras = [];

            try {
                let idSaveSearch = `customsearch_ptly_letras_pp_nd`;

                let saveSearch = search.load({
                    id: idSaveSearch
                });

                let filtroID = search.createFilter({
                    name: `internalid`,
                    operator: search.Operator.ANYOF,
                    values: arrayND
                });
                saveSearch.filters.push(filtroID);

                let resultSearch = saveSearch.run();
                let resultIndex = 0;
                let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
                let resultado; // temporary variable used to store the result set
                let rangoInicial = 0;
                let completeResultSet = [];

                do {
                    resultado = resultSearch.getRange({
                        start: resultIndex,
                        end: resultIndex + resultStep
                    });

                    if (!isEmpty(resultado) && resultado.length > 0) {
                        if (rangoInicial == 0) completeResultSet = resultado;
                        else completeResultSet = completeResultSet.concat(resultado);
                    }
                    resultIndex = resultIndex + resultStep;
                } while (!isEmpty(resultado) && resultado.length > 0)
                rangoInicial = rangoInicial + resultStep;

                for (let i = 0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++) {
                    let insertPrev = false;
                    let arraIdsAuxND = [];
                    let objND = {};
                    objND.idND = completeResultSet[i].getValue({ name: resultSearch.columns[0] });
                    objND.amount = completeResultSet[i].getValue({ name: resultSearch.columns[17] });
                    objND.idLetra = completeResultSet[i].getValue({ name: resultSearch.columns[18] });
                    objND.tranid = completeResultSet[i].getValue({ name: resultSearch.columns[15] });

                    if (!isEmpty(objND.tranid)) {
                        let arraIds = objND.tranid.toString().split(`,`);
                        arraIdsAuxND = arraIds.filter((item, index) => {
                            return arraIds.indexOf(item) === index;
                        });
                        objND.tranid = arraIdsAuxND.toString();
                    }

                    if (!isEmpty(objND.idLetra)) {
                        let arraIds = objND.idLetra.toString().split(`,`);
                        let arraIdsAux = arraIds.filter((item, index) => {
                            return arraIds.indexOf(item) === index;
                        });

                        if (arraIdsAux.length > 1) {
                            for (let k = 0; k < arraIdsAux.length; k++) {
                                let objND = {};
                                objND.idND = completeResultSet[i].getValue({ name: resultSearch.columns[0] });
                                objND.amount = completeResultSet[i].getValue({ name: resultSearch.columns[17] });
                                objND.idLetra = arraIdsAux[k];

                                if (arraIdsAuxND.length > 1)
                                    objND.tranid = arraIdsAuxND[k];
                                else
                                    objND.tranid = arraIdsAuxND.toString();

                                arrayLetras.push(objND);
                                insertPrev = true;
                            }
                        }
                        else {
                            objND.idLetra = arraIdsAux.toString();
                        }
                    }

                    if (!insertPrev)
                        arrayLetras.push(objND);
                }
                return arrayLetras;
            }
            catch (e) {
                log.error(`497.`, `Excepcion en function loadND - Detalles: ${JSON.stringify(e)}`);
                return arrayND;
            }
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit
        };

    });
