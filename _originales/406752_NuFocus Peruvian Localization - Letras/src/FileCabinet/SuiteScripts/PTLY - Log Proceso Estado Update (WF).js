/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/record`, `N/search`],

 function (record, search) {
   
    const nameProcess = `PTLY - Log Proceso Estado Update (WF)`; //Process name for LOGS

    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @Since 2016.1
     */
    function onAction(scriptContext) {

        log.audit(nameProcess, `onAction - INICIO del proceso`);

        try
        {
            const idSublist = `recmachcustrecord_ptly_letra_proc_log_d_id`;
            const recId = scriptContext.newRecord.id;
            const recType = scriptContext.newRecord.type;
            let idEstadoGeneral = '';
            let paramReturn = null;
            log.debug(nameProcess,`30. recId: ${recId} - recType: ${recType}`);
            log.debug(nameProcess,`31. scriptContext: ${JSON.stringify(scriptContext)}`);

            //const rec = scriptContext.newRecord;
            const rec = record.load({
                type: recType,
                id: recId,
                isDynamic: true
            });

            if (!isEmpty(rec))
            {
                let countLinesLetras = rec.getLineCount({ sublistId: idSublist });
                log.debug(nameProcess, `43 - countLinesLetras: ${countLinesLetras}`);
                let contador = 0;
                let contadorVoid = 0;
                let arrayLetras = [];

                for (k = 0; k < countLinesLetras; k++)
                {
                    rec.selectLine({
                        sublistId: idSublist,
                        line: k
                    });
        
                    let idLetra = rec.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_ptly_letra_proc_log_d_trans`
                    });

                    if (!isEmpty(idLetra))
                        arrayLetras.push(idLetra);
                }
    
                log.debug(nameProcess, `64 - arrayLetras: ${JSON.stringify(arrayLetras)}`);

                if (arrayLetras.length > 0)
                {
                    let resultLL = loadLetras(arrayLetras);
                    log.debug(nameProcess, `69 - resultLL: ${JSON.stringify(resultLL)}`);

                    let resultLLV = loadLetrasVoid(arrayLetras);
                    log.debug(nameProcess, `72 - resultLLV: ${JSON.stringify(resultLLV)}`);

                    if (resultLL.length > 0)
                    {
                        let arrayEstadosLPC = loadEstadosLPC();
                        log.debug(nameProcess, `77. arrayEstadosLPC: ${JSON.stringify(arrayEstadosLPC)}`);

                        if (arrayEstadosLPC.length > 0)
                        {
                            for (k = 0; k < countLinesLetras; k++)
                            {
                                rec.selectLine({
                                    sublistId: idSublist,
                                    line: k
                                });
                    
                                let idLetra = rec.getCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `custrecord_ptly_letra_proc_log_d_trans`
                                });

                                if (!isEmpty(idLetra))
                                {
                                    let resultFilter = resultLL.filter(element => (element.letraId == idLetra));
                                    log.debug(nameProcess, `96. resultFilter: ${JSON.stringify(resultFilter)}`);
                                    if (resultFilter.length > 0)
                                    {
                                        let resultFilter2 = arrayEstadosLPC.filter(element => element.idEstado == resultFilter[0].letraStatus);
                                        log.debug(nameProcess, `100. resultFilter2: ${JSON.stringify(resultFilter2)}`);

                                        if (resultFilter2.length > 0)
                                        {
                                            rec.setCurrentSublistValue({
                                                sublistId: idSublist,
                                                fieldId: `custrecord_ptly_letra_proc_log_d_est_let`,
                                                value: resultFilter2[0].idInterno
                                            });

                                            let resultFilter3 = resultLLV.filter(element => (element.letraId == idLetra));
                                            log.debug(nameProcess, `111. resultFilter3: ${JSON.stringify(resultFilter3)}`);

                                            if (resultFilter3.length > 0)
                                            {
                                                rec.setCurrentSublistValue({
                                                    sublistId: idSublist,
                                                    fieldId: `custrecord_ptly_letra_proc_log_d_void`,
                                                    value: true
                                                });
                                                contadorVoid++;
                                            }

                                            rec.commitLine({
                                                sublistId: idSublist
                                            });

                                            if (resultFilter3.length == 0)
                                                contador++

                                            if (k == 0)
                                                idEstadoGeneral = resultFilter2[0].idInterno;
                                        }
                                    }
                                }
                            }      
                            
                            log.debug(nameProcess, `137. contador: ${contador}`);

                            if (contador > 0 || contadorVoid > 0)
                            {
                                let voidStatusRT = null;
                                let voidStatusCurrent = null;
                                let statusGeneralCurrent = null;
                                //DEVUELVE LA CANTIDAD DE LETRAS AGRUPADAS POR ESTADO, SI EXISTE UN UNICO GRUPO SIGNIFICA QUE TODAS LAS LETRAS TIENEN EL MISMO ESTADO
                                let resultLLC = loadLetrasCount(arrayLetras);
                                log.debug(nameProcess, `143. resultLLC: ${JSON.stringify(resultLLC)} - idEstadoGeneral: ${idEstadoGeneral} - paramReturn: ${paramReturn}`);

                                if (resultLLC.length > 1)
                                    idEstadoGeneral = '';
                                
                                if (resultLLC.length == 1)
                                {
                                    if (resultLLC[0].count == contador)
                                        paramReturn = idEstadoGeneral;
                                }

                                if (contadorVoid == resultLL.length)
                                {
                                    voidStatusRT = true;
                                    voidStatusCurrent = rec.getValue({
                                        fieldId: `custrecord_ptly_letra_proc_log_anul_ok`
                                    });

                                    rec.setValue({
                                        fieldId: `custrecord_ptly_letra_proc_log_anul_ok`,
                                        value: voidStatusRT
                                    });                                    
                                }

                                statusGeneralCurrent = rec.getValue({
                                    fieldId: `custrecord_ptly_letra_proc_log_estado_ge`
                                });

                                rec.setValue({
                                    fieldId: `custrecord_ptly_letra_proc_log_estado_ge`,
                                    value: idEstadoGeneral
                                });

                                log.debug(nameProcess, `179. voidStatusCurrent != voidStatusRT: ${voidStatusCurrent != voidStatusRT} - idEstadoGeneral != statusGeneralCurrent: ${idEstadoGeneral != statusGeneralCurrent}`);
                                //SE ACTUALIZA REGISTRO SOLO SI SE DETECTAN DIFERENCIAS EN LOS CAMPOS A ACTUALIZAR
                                if ((voidStatusCurrent != voidStatusRT) || (idEstadoGeneral != statusGeneralCurrent))
                                {
                                    let idRecord = rec.save({
                                        enableSourcing: false,
                                        ignoreMandatoryFields: false
                                    });
                                    log.debug(nameProcess, `187. idRecord: ${idRecord} - idEstadoGeneral: ${idEstadoGeneral} - paramReturn: ${paramReturn}`);
                                }
                            }
                        }
                    }
                    else
                    {
                        if (resultLLV.length > 0)
                        {
                            let voidStatusCurrent = null;
                            let voidStatusRT = null;
                            for (k = 0; k < countLinesLetras; k++)
                            {
                                rec.selectLine({
                                    sublistId: idSublist,
                                    line: k
                                });
                    
                                let idLetra = rec.getCurrentSublistValue({
                                    sublistId: idSublist,
                                    fieldId: `custrecord_ptly_letra_proc_log_d_trans`
                                });

                                if (!isEmpty(idLetra))
                                {
                                    let resultFilter = resultLLV.filter(element => (element.letraId == idLetra));
                                    log.debug(nameProcess, `212. resultFilter: ${JSON.stringify(resultFilter)}`);
                                    if (resultFilter.length > 0)
                                    {
                                        rec.setCurrentSublistValue({
                                            sublistId: idSublist,
                                            fieldId: `custrecord_ptly_letra_proc_log_d_void`,
                                            value: true
                                        });

                                        rec.commitLine({
                                            sublistId: idSublist
                                        });

                                        contadorVoid++;
                                    }
                                }
                            }

                            if (contadorVoid == countLinesLetras)
                            {
                                voidStatusRT = true;
                                voidStatusCurrent = rec.getValue({
                                    fieldId: `custrecord_ptly_letra_proc_log_anul_ok`
                                });

                                rec.setValue({
                                    fieldId: `custrecord_ptly_letra_proc_log_anul_ok`,
                                    value: voidStatusRT
                                });                                    
                            }
                            log.debug(nameProcess, `243. voidStatusRT != voidStatusCurrent: ${voidStatusRT != voidStatusCurrent}`);
                            if (voidStatusRT != voidStatusCurrent)
                            {
                                let idRecord = rec.save({
                                    enableSourcing: false,
                                    ignoreMandatoryFields: false
                                });
                                log.debug(nameProcess, `250. idRecord: ${idRecord} - idEstadoGeneral: ${idEstadoGeneral} - paramReturn: ${paramReturn}`);
                            }
                        }
                    }
                }
                
            }
            return paramReturn;
        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
        }

        log.audit(nameProcess, `onAction - FIN del nameProcess`);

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

    let loadLetras = (arrayId) => {

        let arrayLetras = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_status`
            });

            let filtroID = search.createFilter({
                name: `internalid`,
                operator: search.Operator.ANYOF,
                values: arrayId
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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let obj = {};
                obj.letraId = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                obj.letraStatus = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                arrayLetras.push(obj);
            }
            
            return arrayLetras;
        }
        catch(e)
        {
            log.error(nameProcess,`Excepcion en function loadLetras - Detalles: ${JSON.stringify(e)}`);
            return arrayLetras;
        }
    }

    let loadEstadosLPC = () => {

        let arrayEstados = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_estado_general`
            });

            let filtroLPC = search.createFilter({
                name: `custrecord_ptly_letra_trans_stat_lpc`,
                operator: search.Operator.IS,
                values: true
            });
            saveSearch.filters.push(filtroLPC);
    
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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let obj = new Object();
                obj.idInterno = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                obj.name = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                obj.idEstado = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                arrayEstados.push(obj);
            }
            
            return arrayEstados;
        }
        catch(e)
        {
            log.error(nameProcess,`Excepcion en function loadEstadosLPC - Detalles: ${JSON.stringify(e)}`);
            return arrayEstados;
        }
    }

    let loadLetrasCount = (arrayId) => {

        let arrayLetras = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_status_2`
            });

            let filtroID = search.createFilter({
                name: `internalid`,
                operator: search.Operator.ANYOF,
                values: arrayId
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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let obj = {};
                obj.count = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                obj.letraStatus = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                arrayLetras.push(obj);
            }
            
            return arrayLetras;
        }
        catch(e)
        {
            log.error(nameProcess,`Excepcion en function loadLetrasCount - Detalles: ${JSON.stringify(e)}`);
            return arrayLetras;
        }
    }

    let loadLetrasVoid = (arrayId) => {

        let arrayLetras = [];

        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_status_3`
            });

            let filtroID = search.createFilter({
                name: `internalid`,
                operator: search.Operator.ANYOF,
                values: arrayId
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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let obj = {};
                obj.letraId = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                obj.letraStatus = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                arrayLetras.push(obj);
            }
            
            return arrayLetras;
        }
        catch(e)
        {
            log.error(nameProcess,`Excepcion en function loadLetras - Detalles: ${JSON.stringify(e)}`);
            return arrayLetras;
        }
    }

    return {
        onAction : onAction
    };
    
});
