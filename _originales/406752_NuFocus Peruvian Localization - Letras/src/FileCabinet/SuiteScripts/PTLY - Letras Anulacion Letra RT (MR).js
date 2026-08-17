/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/record`, `N/search`, `N/runtime`],

 function (record, search, runtime) {
 
    const proceso = `PTLY - Letras Anulacion Letra RT RT (MR)`;

     let getInputData = () => {

        const proceso = "PTLY - Letras Anulacion Letra RT - getInputData";
         
         let dataProcesar = [];
 
         log.audit(proceso, `GetInputData - INICIO`);
 
         try
         {
             let data = getDetail();
 
             if (data.length > 0)
             {
                 let data2 = getDetail2(data)
                 dataProcesar = data2;
             }
             else
             {
                 log.error(proceso, `No se encontró información de transacciones a procesar`);
             }
 
             log.audit(proceso,`Cantidad de registros a procesar: ${dataProcesar.length} - Data a procesar: ${JSON.stringify(dataProcesar)}`);
 
             log.debug(proceso, `GetInputData - FIN`);

             return dataProcesar;
         }
         catch(err)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(err)}`);
             return null;
         }
     }
   
     let map = (context) => {
 
         const proceso = "PTLY - Letras Anulacion Letra RT - Map";
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: ${JSON.stringify(result)}`);
 
             if (!isEmpty(result))
             {
                let key = result.idLetraTrans;
                context.write(key, JSON.stringify(result));
             }
         }
         catch (e)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
         }
         log.debug(proceso, `Map - FIN`);
     }
 
     let reduce = (context) => {
 
         const proceso = "PTLY - Letras Anulacion Letra RT - Reduce";
         const script = runtime.getCurrentScript();

         log.debug(proceso, `Reduce - INICIO`);
         log.debug(proceso, `77. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
 
         let respuesta = { error: false, message:``, key: context.key, data: {} };
         let mensaje = "";

         try
         {
             log.debug(proceso, `84. Reduce - Key : ${context.key} - Context - Values : ${JSON.stringify(context.values)}`);
 
             if (!isEmpty(context.values) && context.values.length > 0)
             {
                 for (let k = 0; k < context.values.length; k++)
                 {
                     let data = JSON.parse(context.values[k]);

                     try
                     {
                        let resultVoid = voidTrans(data);
                        log.debug(proceso, `95.  resultVoid: `+JSON.stringify(resultVoid));
        
                        if (!resultVoid.error)
                        {                            
                            let obj = {};
                            obj.idLetraRT = data.idLetraRT;
                            obj.idLetraTrans = data.idLetraTrans;
                            context.write(context.key, JSON.stringify(obj));
                        }
                        else
                        {
                            let mensaje = `106. Error al anular registro de "Letra" ID: ${data.idLetraRT}, Letra Deudores ID: ${data.idLetraTrans} - Detalles: ${resultVoid.mensaje}`;
                            log.error(proceso, mensaje);
                        }
                     }
                     catch(e)
                     {
                         log.error(proceso, `Excepción: ${JSON.stringify(e)}`);
                     }
                 }
             }
         }
         catch (e)
         {
             respuesta.error = true;
             mensaje = `Excepcion Inesperada - Mensaje: ${JSON.stringify(e)}`;
             respuesta.detalle_error = mensaje;
             log.error(`Reduce error - `, mensaje);
         }
         log.debug(proceso, `Reduce - FIN`);
     }
 
     let summarize = (summary) => {
 
         const proceso = `PTLY - Letras Anulacion Letra RT - Summarize`;
         dataProcesar = [];
         idLogs = [];
 
         try {
 
             log.debug(proceso, `Inicio - Summarize - summary: ${JSON.stringify(summary)}`);
 
             summary.output.iterator().each(function (key, value)
             {
                 let objResp = JSON.parse(value);
                 if (!isEmpty(objResp))
                 {
                     dataProcesar.push(objResp);
                 }  
                 return true;
             });
 
             if (dataProcesar.length > 0)
             {
                 for (let i=0; i < dataProcesar.length; i++)
                 {
                     log.debug(proceso,`Registro Letra: ${dataProcesar[i].idLetraRT} - Letra Deudores: ${dataProcesar[i].idLetraTrans} procesada correctamente.`);
                 }
             }
 
             log.audit(proceso,`Total registros procesados: ${dataProcesar.length}`);
 
             log.debug(proceso, `Fin - Summarize`);
 
         }
         catch (e)
         {
             log.error(`Summarize catch error`, JSON.stringify(e.message));
         }
     }

     let getDetail = () => 
     {
        let data = [];
 
        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_rechazada`
            });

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
                data.push(completeResultSet[i].getValue({name: resultSearch.columns[1]}));
            }
        
            return data;
        }
        catch(e)
        {
            log.error(`207`, `Excepcion en function getDetail - Detalles: ${JSON.stringify(e)}`);
            return data;
        }
     }

     let getDetail2 = (array) => 
     {
        let data = [];
 
        try
        {
            let saveSearch = search.load({
                id: `customsearch_ptly_letras_no_reject`
            });

            let filtroId = search.createFilter({
                name: `internalid`,
                operator: search.Operator.ANYOF,
                values: array
            });
            saveSearch.filters.push(filtroId);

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
                let objeto = {};
                objeto.idLetraRT = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                objeto.idLetraTrans = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                data.push(objeto);
            }
        
            return data;
        }
        catch(e)
        {
            log.error(`263`, `Excepcion en function getDetail - Detalles: ${JSON.stringify(e)}`);
            return data;
        }
     }

    let voidTrans = (data) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let currScript = runtime.getCurrentScript();
            let idStatus = currScript.getParameter(`custscript_ptly_letra_anul_letra_rt_1`);

            let letraRecord = record.load({
                type: `customsale_ns_deudor_letra`,
                id: data.idLetraTrans
            });

            if (!isEmpty(letraRecord) && !isEmpty(idStatus))
            {
                letraRecord.setValue({
                    fieldId: `transtatus`,
                    value: idStatus
                });

                letraRecord.setValue({
                    fieldId: `custbody_ptly_letra_anulada`,
                    value: true
                });

                let id = letraRecord.save();

                responseObj.idRec = id;  
            }
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al cargar transacción de Letra Deudores ID: ${data.idLetraTrans} - Letra RT ID: ${data.idLetraRT} - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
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

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });