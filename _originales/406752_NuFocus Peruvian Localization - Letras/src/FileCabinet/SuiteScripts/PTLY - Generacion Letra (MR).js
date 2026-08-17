/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
define([`N/record`, `N/search`, `N/runtime`, `N/format`],

    function (record, search, runtime, format) {

        function getInputData() {

            const proceso = "PTLY - Generacion Letra (MR)";
            let dataProcesar = [];

            log.audit(proceso, `GetInputData - INICIO`);

            try {
                let data = getLetrasDet();

                if (data.length > 0) {
                    dataProcesar = data;
                }
                else {
                    log.error(proceso, `No se encontró información de transacciones a procesar`);
                }

                log.audit(proceso, `Cantidad de registros a procesar: ${dataProcesar.length} - Data a procesar: ${JSON.stringify(dataProcesar)}`);

                log.debug(proceso, `GetInputData - FIN`);

                return dataProcesar;
            }
            catch (err) {
                log.error(proceso, `Excepción: ${JSON.stringify(err)}`);
                return null;
            }
        }


        function map(context) {

            const proceso = "PTLY - Generacion Letra - Map";

            log.debug(proceso, `Map - INICIO`);

            try {
                let result = JSON.parse(context.value);
                log.debug(proceso, `Map - Datos a procesar: ` + JSON.stringify(result));

                if (!isEmpty(result)) {
                    let key = `${result.idLetra}.${result.idLetraDet}`;
                    context.write(key, JSON.stringify(result));
                }
            }
            catch (e) {
                log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
            }
            log.debug(proceso, `Map - FIN`);
        }


        function reduce(context) {

            const proceso = "PTLY - Generacion Letra - Reduce";
            const script = runtime.getCurrentScript();

            log.debug(proceso, `Reduce - INICIO`);
            log.debug(proceso, `75. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);

            let respuesta = { error: false, message: ``, key: context.key, data: {} };
            let mensaje = "";

            try {
                log.debug(proceso, `82. Reduce - Key : ` + context.key + ` - Context - Values : ` + JSON.stringify(context.values));

                if (!isEmpty(context.values) && context.values.length > 0) {
                    for (let k = 0; k < context.values.length; k++) {
                        let data = JSON.parse(context.values[k]);

                        try {
                            let resultCreate = crearLetra(data);
                            log.debug(proceso, `93.  resultCreate: ` + JSON.stringify(resultCreate));

                            if (!resultCreate.error) {
                                let resultUpd = updLetraDet(data, resultCreate.idRec, false, ``);
                                log.debug(proceso, `98.  resultUpd: ` + JSON.stringify(resultUpd));

                                if (!resultUpd.error) {
                                    let obj = {};
                                    obj.idLetra = data.idLetra;
                                    obj.idLetraDetalle = data.idLetraDet;
                                    obj.idLetraTransac = resultCreate.idRec;
                                    respuesta.data = obj;
                                    context.write(context.key, JSON.stringify(obj));

                                    let dataLetraGen = getLetrasGeneradas(data.idLetra);
                                    log.debug(proceso, `110.  dataLetraGen: ${JSON.stringify(dataLetraGen)} - data.cantidadLetras: ${data.cantidadLetras}`);

                                    if (dataLetraGen.length > 0) {
                                        if (dataLetraGen[0].cantLetrasGen == data.cantidadLetras) {
                                            let resultUpdLetra = updLetra(data, false, ``);
                                            log.debug(proceso, `117.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
                                        }
                                    }
                                }
                                else {
                                    log.error(proceso, `123. Error al actualizar registro Letra Detalle ID: ${data.idLetraDet} - Letra ID: ${data.idLetra} - Detalles: ${resultUpd.mensaje}`);
                                }
                            }
                            else {
                                let mensaje = `Error al crear transaccion de Letra para Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${resultCreate.mensaje}`;
                                let resultUpd = updLetraDet(data, ``, true, mensaje);
                                log.debug(proceso, `130.  resultUpd: ` + JSON.stringify(resultUpd));

                                if (!resultUpd.error) {
                                    let resultUpdLetra = updLetra(data, true, `Error al generar transacciones de letras, por favor verifique el error por cada registro de detalle.`);
                                    log.debug(proceso, `135.  resultUpdLetra: ${JSON.stringify(resultUpdLetra)}`);
                                }
                            }
                        }
                        catch (e) {
                            log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
                        }
                    }
                }
            }
            catch (e) {
                respuesta.error = true;
                mensaje = `Excepcion Inesperada - Mensaje: ` + JSON.stringify(e.message);
                respuesta.detalle_error = mensaje;
                log.error(`Reduce error - `, mensaje);
            }
            log.debug(proceso, `Reduce - FIN`);
        }


        function summarize(summary) {

            const proceso = "PTLY - Generacion Letra - Summarize";
            dataProcesar = [];

            try {

                log.debug(proceso, `Inicio - Summarize - summary: ` + JSON.stringify(summary));

                summary.output.iterator().each(function (key, value) {
                    let objResp = JSON.parse(value);
                    if (!isEmpty(objResp)) {
                        dataProcesar.push(objResp);
                    }
                    return true;
                });

                log.debug(proceso, `176. dataProcesada: ` + JSON.stringify(dataProcesar));

                if (dataProcesar.length > 0) {
                    for (let i = 0; i < dataProcesar.length; i++) {
                        log.debug(proceso, `Letra ID: ${dataProcesar[i].idLetra} -  Letra Detalle ID: ${dataProcesar[i].idLetraDetalle} - Transaccion generada: ${dataProcesar[i].idLetraTransac}, procesado correctamente.`);
                    }
                }

                log.audit(proceso, `Total registros procesados: ${dataProcesar.length}`);

                log.debug(proceso, `Fin - Summarize`);

            }
            catch (e) {
                log.error(`Summarize catch error`, JSON.stringify(e.message));
            }
        }


        let getLetrasDet = () => {

            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_letra_det_pending`
            });

            let resultSearch = ssTransactions.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let resultado; // temporary variable used to store the result set

            do {
                // fetch one result set
                resultado = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(resultado) && resultado.length > 0) {
                    if (resultIndex == 0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(resultado) && resultado.length > 0 && resultado.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let objeto = {};
                objeto.idLetraDet = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.idLetra = completeResultSet[j].getValue(resultSearch.columns[1]);
                objeto.idLetraEstado = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[3]);
                objeto.idCliente = completeResultSet[j].getValue(resultSearch.columns[4]);
                objeto.nroDocumento = completeResultSet[j].getValue(resultSearch.columns[5]);
                objeto.idRepVetas = completeResultSet[j].getValue(resultSearch.columns[6]);
                objeto.idFacturas = completeResultSet[j].getValue(resultSearch.columns[7]);
                objeto.idTermino = completeResultSet[j].getValue(resultSearch.columns[8]);
                objeto.idLetraGen = completeResultSet[j].getValue(resultSearch.columns[9]);
                objeto.fecha = completeResultSet[j].getValue(resultSearch.columns[10]);
                objeto.fechaVen = completeResultSet[j].getValue(resultSearch.columns[11]);
                objeto.importe = completeResultSet[j].getValue(resultSearch.columns[12]);
                objeto.cantidadLetras = completeResultSet[j].getValue(resultSearch.columns[13]);
                objeto.idDireccion = completeResultSet[j].getValue(resultSearch.columns[14]);
                objeto.idUbicacion = completeResultSet[j].getValue(resultSearch.columns[15]);
                objeto.idDepartamento = completeResultSet[j].getValue(resultSearch.columns[16]);
                objeto.idClase = completeResultSet[j].getValue(resultSearch.columns[17]);
                objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[18]);
                objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[19]);
                objeto.montoDisponible = completeResultSet[j].getValue(resultSearch.columns[20]);
                data.push(objeto);
            }

            return data;
        }


        let getItemConfigLetra = (idSubsidiaria) => {

            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_nufocus_hab_func`
            });

            if (!isEmpty(idSubsidiaria)) {
                let filtroSubsidiaria = search.createFilter({
                    name: `custrecordnufocus_subsidiaria`,
                    operator: search.Operator.IS,
                    values: idSubsidiaria
                });
                ssTransactions.filters.push(filtroSubsidiaria);
            }

            let resultSearch = ssTransactions.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let resultado; // temporary variable used to store the result set

            do {
                // fetch one result set
                resultado = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(resultado) && resultado.length > 0) {
                    if (resultIndex == 0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(resultado) && resultado.length > 0 && resultado.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let objeto = {};
                objeto.idItem = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.habLetrasVentas = completeResultSet[j].getValue(resultSearch.columns[1]);
                objeto.habLetrasCpras = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.serie = completeResultSet[j].getValue(resultSearch.columns[6]);
                data.push(objeto);
            }

            return data;
        }


        let getLetrasGeneradas = (idLetra) => {

            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_val_letras_gen`
            });

            let filtroLetra = search.createFilter({
                name: `custrecord_ptly_letra_det_letra_id`,
                operator: search.Operator.IS,
                values: idLetra
            });
            ssTransactions.filters.push(filtroLetra);

            let resultSearch = ssTransactions.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let resultado; // temporary variable used to store the result set

            do {
                // fetch one result set
                resultado = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(resultado) && resultado.length > 0) {
                    if (resultIndex == 0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(resultado) && resultado.length > 0 && resultado.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let objeto = {};
                objeto.cantLetrasGen = completeResultSet[j].getValue(resultSearch.columns[0]);
                data.push(objeto);
            }

            return data;
        }

        let crearLetra = (data) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            let idSerie = null;

            try {
                let params = getParams();

                log.debug(`361`, `params: ${JSON.stringify(params)}`);

                if (!isEmpty(params) && !params.error) {
                    const idSublist = `item`;

                    const recordTransac = record.create({
                        type: `customsale_ns_deudor_letra`,
                        isDynamic: true,
                    });

                    let subsidiaria = null;

                    recordTransac.setValue({
                        fieldId: `entity`,
                        value: data.idCliente
                    });

                    if (!isEmpty(data.idSubsidiaria)) {
                        subsidiaria = data.idSubsidiaria;

                        recordTransac.setValue({
                            fieldId: `subsidiary`,
                            value: subsidiaria
                        });
                    }

                    recordTransac.setValue({
                        fieldId: `currency`,
                        value: data.idMoneda
                    });

                    if (data.montoRetencion > 0) {
                        recordTransac.setValue({
                            fieldId: `custbody_ns_retencion_letra`,
                            value: true
                        });
                    }

                    if (!isEmpty(data.idUbicacion)) {
                        recordTransac.setValue({
                            fieldId: `location`,
                            value: data.idUbicacion
                        });
                    }

                    if (!isEmpty(data.idDepartamento)) {
                        recordTransac.setValue({
                            fieldId: `department`,
                            value: data.idDepartamento
                        });
                    }

                    if (!isEmpty(data.idClase)) {
                        recordTransac.setValue({
                            fieldId: `class`,
                            value: data.idClase
                        });
                    }

                    if (!isEmpty(data.idDireccion)) {
                        recordTransac.setValue({
                            fieldId: `billaddresslist`,
                            value: data.idDireccion
                        });
                    }

                    recordTransac.setValue({
                        fieldId: `trandate`,
                        value: format.parse({ value: data.fecha, type: format.Type.DATE })
                    });

                    recordTransac.setValue({
                        fieldId: `terms`,
                        value: ``
                    });

                    recordTransac.setValue({
                        fieldId: `duedate`,
                        value: format.parse({ value: data.fechaVen, type: format.Type.DATE })
                    });

                    recordTransac.setValue({
                        fieldId: `transtatus`,
                        value: params.idEstadoTrans
                    });

                    recordTransac.setValue({
                        fieldId: `custbody_ptly_letra_relacionada`,
                        value: data.idLetra
                    });

                    let dataConfig = getItemConfigLetra(subsidiaria);

                    if (dataConfig.length > 0) {
                        if (!isEmpty(dataConfig[0].idItem)) {
                            recordTransac.selectNewLine({
                                sublistId: idSublist
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: idSublist,
                                value: dataConfig[0].idItem
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `quantity`,
                                value: 1,
                                ignoreFieldChange: false
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `price`,
                                value: -1
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `grossamt`,
                                value: data.montoDisponible
                            });

                            recordTransac.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `amount`
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `amount`,
                                value: data.montoDisponible,
                                ignoreFieldChange: false
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `rate`,
                                value: data.montoDisponible,
                                ignoreFieldChange: false
                            });

                            recordTransac.commitLine({
                                sublistId: idSublist
                            });

                            recordTransac.setValue({
                                fieldId: `custbody_ptly_letra_gen_ref`,
                                value: false
                            });

                            idSerie = dataConfig[0].serie;
                            log.debug(`510`, `idSerie: ${idSerie}`);

                            if (!isEmpty(idSerie)) {
                                let serieData = getSerie(idSerie);
                                let serieImpresion = null;
                                let serieDigitos = null;
                                let serieInicio = null;
                                log.debug(`518`, `serieData: ${JSON.stringify(serieData)}`);

                                if (!isEmpty(serieData)) {
                                    serieImpresion = serieData.custrecord_ns_serie_impresion;
                                    serieInicio = serieData.custrecord_ns_serie_inicio;
                                    serieDigitos = serieData.custrecord_ns_digitos

                                    if (!isEmpty(serieImpresion)) {
                                        if (!isEmpty(serieInicio)) {
                                            if (!isEmpty(serieDigitos)) {
                                                let numero = parseInt(serieInicio) + parseInt(1);
                                                let numeroStr = numero.toString().padStart(serieDigitos, `0`);
                                                let tranid = `${serieImpresion}-${numeroStr}`;
                                                log.debug(`536`, `tranid: ${tranid}`);

                                                let id = recordTransac.save();

                                                if (!isEmpty(id)) {
                                                    let idAux = record.submitFields({
                                                        type: `customsale_ns_deudor_letra`,
                                                        id: id,
                                                        values: {
                                                            tranid: tranid,
                                                            custbody_ptly_nro_letra_origen: tranid
                                                        },
                                                        options: {
                                                            enableSourcing: false,
                                                            ignoreMandatoryFields: true
                                                        }
                                                    });

                                                    if (!isEmpty(idAux)) {
                                                        let resp = updSerie(idSerie, numero);
                                                        log.debug(`556`, `resp: ${JSON.stringify(resp)}`);
                                                    }
                                                    responseObj.idRec = id;
                                                }
                                            }
                                            else {
                                                responseObj.error = true;
                                                responseObj.mensaje = `No se generó transacción porque el valor de serie digito es vacio o nulo. ID Serie: ${idSerie} - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                                            }
                                        }
                                        else {
                                            responseObj.error = true;
                                            responseObj.mensaje = `No se generó transacción porque el valor de serie de inicio es vacio o nulo. ID Serie: ${idSerie} - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                                        }
                                    }
                                    else {
                                        responseObj.error = true;
                                        responseObj.mensaje = `No se generó transacción porque el valor de serie de impresion es vacio o nulo. ID Serie: ${idSerie} - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                                    }
                                }
                                else {
                                    responseObj.error = true;
                                    responseObj.mensaje = `No se generó transacción porque la consulta de la data del numero de serie no devolvio informacion - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                                }
                            }
                            else {
                                responseObj.error = true;
                                responseObj.mensaje = `No se generó transacción porque no se pudo determinar el ID del numero de serie de letra - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                            }
                        }
                        else {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción dado que no se encontró item a especificar en la transacción - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                        }
                    }
                    else {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva - Letra ID: ${data.idLetra} - Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
                    }
                }
                else {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al cargar los parametros del script para crear transaccion ID Letra: ${data.idLetra}`;
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al crear transacción ID Letra: ${data.idLetra} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
        }

        let updLetraDet = (data, idLetraTrans, error, mensaje) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            let id = null;

            try {
                const recordLetra = record.load({
                    type: `customrecord_ptly_letra_det`,
                    id: data.idLetraDet,
                    isDynamic: true
                });

                if (!isEmpty(recordLetra)) {
                    if (!error) {
                        recordLetra.setValue({
                            fieldId: `custrecord_ptly_letra_det_letra_trans`,
                            value: idLetraTrans
                        });

                        recordLetra.setValue({
                            fieldId: `custrecord_ptly_letra_det_proc_det`,
                            value: mensaje
                        });
                    }
                    else {
                        recordLetra.setValue({
                            fieldId: `custrecord_ptly_letra_det_proc_det`,
                            value: mensaje
                        });
                    }

                    id = recordLetra.save();
                }

                responseObj.idRec = id;
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al actualizar Letra Detalle ID: ${data.idLetraDet} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
        }

        let updLetra = (data, error, mensaje) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            let id = null;

            try {
                let actualizar = true;
                let params = getParams();

                if (!isEmpty(params) && !params.error) {
                    const recordLetra = record.load({
                        type: `customrecord_ptly_letra`,
                        id: data.idLetra,
                        isDynamic: true
                    });

                    if (!isEmpty(recordLetra)) {
                        if (error) {
                            let estadoActual = recordLetra.getValue({
                                fieldId: `custrecord_ptly_letra_estado_proc`
                            });

                            if (estadoActual == params.estadoError) {
                                actualizar = false;
                            }
                            else {
                                recordLetra.setValue({
                                    fieldId: `custrecord_ptly_letra_estado_proc`,
                                    value: params.estadoError
                                });

                                recordLetra.setValue({
                                    fieldId: `custrecord_ptly_letra_detalle`,
                                    value: mensaje
                                });
                            }
                        }
                        else {
                            recordLetra.setValue({
                                fieldId: `custrecord_ptly_letra_estado_proc`,
                                value: params.estadoOk
                            });

                            recordLetra.setValue({
                                fieldId: `custrecord_ptly_letra_detalle`,
                                value: ``
                            });
                        }

                        if (actualizar) {
                            id = recordLetra.save();
                        }
                    }

                    responseObj.idRec = id;
                }
                else {
                    responseObj.error = true;
                    responseObj.mensaje = `Error al cargar los parametros del script para actualizar estado de Letra - ID Letra ${data.idLetra}`;
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al actualizar Letra ID: ${data.idLetra} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
        }

        let getSerie = (idSerie) => {

            let data = search.lookupFields({
                type: `customrecord_ns_serie_cxc`,
                id: idSerie,
                columns: [`custrecord_ns_serie_impresion`, `custrecord_ns_serie_inicio`, `custrecord_ns_digitos`]
            });

            return data;
        }

        let updSerie = (idSerie, nro) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            let id = null;

            try {
                const serieRecord = record.load({
                    type: `customrecord_ns_serie_cxc`,
                    id: idSerie,
                    isDynamic: true
                });

                if (!isEmpty(serieRecord)) {
                    serieRecord.setValue({
                        fieldId: `custrecord_ns_serie_inicio`,
                        value: nro
                    });

                    id = serieRecord.save();
                    responseObj.idRec = id;
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al actualizar correlativo planilla banco ID Config: ${idConfig} - Nro: ${nro} - Detalles: ${JSON.stringify(e.message)}`;
            }
            return responseObj;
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
                var currScript = runtime.getCurrentScript();
                response.estadoOk = currScript.getParameter('custscript_ptly_gen_letra_mr_ok_estad');
                response.estadoError = currScript.getParameter('custscript_ptly_gen_letra_mr_error_est');
                response.idEstadoTrans = currScript.getParameter('custscript_ptly_gen_letra_mr_idestado');
            } catch (e) {
                response.error = true;
                response.mensaje = "Netsuite Error - Excepción: " + e.message;
            }

            return response;
        }

        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        }
    });