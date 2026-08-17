/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
 define([`N/record`, `N/config`, `N/transaction`, `N/runtime`, `N/search`],

 function(record, config, transaction, runtime, search) {
    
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
 
         const nameProcess = `afterSubmit`;
         log.audit(nameProcess, `INICIO`);
 
         try
         {
             const recId = scriptContext.newRecord.id;
             const recType = scriptContext.newRecord.type;
             log.debug(nameProcess, `54.  recType: ${recType} - recId: ${recId}`);
 
             if (recType == `journalentry`)
             {
                 if (!isEmpty(recId))
                 {
                     const recordTransac = record.load({
                         type: record.Type.JOURNAL_ENTRY,
                         id: recId,
                         isDynamic: true
                     });
 
                     log.debug(nameProcess, `66.  recordTransac: ${JSON.stringify(recordTransac)}`);
 
                     if (!isEmpty(recordTransac))
                     {
                         const createdFrom = recordTransac.getValue({
                             fieldId: `createdfrom`
                         });
 
                         log.debug(nameProcess, `74.  createdFrom: ${createdFrom}`);
 
                         if (!isEmpty(createdFrom))
                         {
                            const recordTransacLetra = record.load({
                                type: `customsale_ns_deudor_letra`,
                                id: createdFrom,
                                isDynamic: true
                            });
        
                            log.debug(nameProcess, `84.  recordTransacLetra: ${JSON.stringify(recordTransacLetra)}`);
        
                            if (!isEmpty(recordTransacLetra))
                            {
                                const voided = recordTransacLetra.getValue({
                                    fieldId: `voided`
                                });
        
                                log.debug(nameProcess, `92.  voided: ${voided}`);
        
                                if (isEmpty(voided))
                                    voided = `F`;

                                log.debug(nameProcess, `97.  voided: ${voided}`);

                                if (voided == `T`)
                                {
                                   let dataLetraPend = getLetrasPendientes(createdFrom);
                                   log.debug(nameProcess, `102.  dataLetraPend: ${JSON.stringify(dataLetraPend)} - dataLetraPend.length: ${dataLetraPend.length}`);
       
                                   if (dataLetraPend.length > 0)
                                   {
                                       log.debug(nameProcess, `106. Canje Letra ID ${dataLetraPend[0].idCredito} ENCONTRADO`);
                                       let idCanje = dataLetraPend[0].idCredito;
                                       let resultVoid = voidTrans(idCanje);
                                       log.debug(nameProcess, `109.  resultVoid: ${JSON.stringify(resultVoid)}`);
                                   }
                                }
                            }
                         }
                     }
                 }
             }
             else
             {
                 if (!isEmpty(recId))
                 {
                     const recordTransacLetra = record.load({
                         type: `customsale_ns_deudor_letra`,
                         id: recId,
                         isDynamic: true
                     });
 
                     log.debug(nameProcess, `127.  recordTransacLetra: ${JSON.stringify(recordTransacLetra)}`);
 
                     if (!isEmpty(recordTransacLetra))
                     {
                         const voided = recordTransacLetra.getValue({
                             fieldId: `voided`
                         });
 
                         log.debug(nameProcess, `135.  voided: ${voided}`);
 
                         if (isEmpty(voided))
                             voided = `F`;
                         log.debug(nameProcess, `139.  voided: ${voided}`);
                         if (voided == `T`)
                         {

                            let dataLetraPend = getLetrasPendientes(recId);
                            log.debug(nameProcess, `144.  dataLetraPend: ${JSON.stringify(dataLetraPend)} - dataLetraPend.length: ${dataLetraPend.length}`);

                            if (dataLetraPend.length > 0)
                            {
                                log.debug(nameProcess, `148. Canje Letra ID ${dataLetraPend[0].idCredito} ENCONTRADO`);
                                let idCanje = dataLetraPend[0].idCredito;
                                let resultVoid = voidTrans(idCanje);
                                log.debug(nameProcess, `151.  resultVoid: ${JSON.stringify(resultVoid)}`);
                            }
                         }
                     }
                 }
             }
 
         } catch (e) {
             log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
         }
 
         log.audit(nameProcess, `FIN`);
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
 
     let voidTrans = (recId) => {
 
         let responseObj = { error: false, mensaje: ``, idRec: null };
 
         try
         {
             let preferenceRV = getAccountPreferenceRV();
 
             if (!preferenceRV.reversalVoiding)//SI LA PREFERENCIA CONTABLE INICIALMENTE ERA FALSE, SE ACTIVA PARA PODER EJECUTAR EL SCRIPT
             {
                 let resultUpd = updAccountPreference(true);
                 log.debug(`206`, `resultUpd-active: ${JSON.stringify(resultUpd)}`);
             }
 
             let id = transaction.void({
                 type: `customsale_ns_canje_letras`, //disable Void Transactions Using Reversing Journals in Account Pref
                 id: recId
             });
 
             if (!preferenceRV.reversalVoiding)//SI LA PREFERENCIA CONTABLE INICIALMENTE ERA FALSE, SE REESTABLECE A FALSE
             {
                 resultUpd = updAccountPreference(false);
                 log.debug(`217`, `resultUpd-desactive: ${JSON.stringify(resultUpd)}`);
             }
 
             responseObj.idRec = id;  
         }
         catch(e)
         {
             responseObj.error = true;
             responseObj.mensaje = `Excepcion inesperada al anular transacción de Canje de Letras ID: ${recId} - Detalles: ${JSON.stringify(e.message)}`;
         }
 
         return responseObj;			
     }
 
     let updAccountPreference = (value) => {
 
         let responseObj = { error: false, mensaje: `` };
 
         try
         {
             const accountingConfig = config.load({
                 type: config.Type.ACCOUNTING_PREFERENCES
             });
 
             let reversalVoiding = accountingConfig.getValue({
                 fieldId: `REVERSALVOIDING`
             });
 
             log.debug(`245`, `value: ${value} - reversalVoiding: ${reversalVoiding}`);
 
             accountingConfig.setValue({
                 fieldId: `REVERSALVOIDING`,
                 value: value
             });
 
             accountingConfig.save();
         }
         catch(e)
         {
             responseObj.error = true;
             responseObj.mensaje = `Excepcion inesperada al actualizar preferencia contable funcion "updAccountPreference" - Detalles: ${JSON.stringify(e)}`;
         }
 
         return responseObj;			
     }
 
     let getAccountPreferenceRV = () => {
 
         let responseObj = { error: false, mensaje: ``, reversalVoiding: false  };
 
         try
         {
             const accountingConfig = config.load({
                 type: config.Type.ACCOUNTING_PREFERENCES
             });
 
             let reversalVoiding = accountingConfig.getValue({
                 fieldId: `REVERSALVOIDING`
             });
 
             responseObj.reversalVoiding = reversalVoiding;
         }
         catch(e)
         {
             responseObj.error = true;
             responseObj.mensaje = `Excepcion inesperada al actualizar preferencia contable funcion "updAccountPreference" - Detalles: ${JSON.stringify(e)}`;
         }
 
         return responseObj;			
     }

     let getLetrasPendientes = (idLetra) => 
     {
        let data = [];
 
        try
        {
            let params = getParams();

            if (!isEmpty(params) && !params.error)
            {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_proc_log_det_3`
                });
 
                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_tipo`,
                    join: `custrecord_ptly_letra_proc_log_d_id`,
                    operator: search.Operator.IS,
                    values: params.idProceso
                });
                saveSearch.filters.push(filtroProceso);
 
                let filtroTransOrigen = search.createFilter({
                    name: `custrecord_ptly_letra_proc_log_d_trans`,
                    operator: search.Operator.IS,
                    values: idLetra
                });
                saveSearch.filters.push(filtroTransOrigen);
 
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
                    objeto.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                    objeto.idCredito = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                    data.push(objeto);
                }
            }
            else
            {
                respuesta.error = true;
                responseObj.mensaje = `Error al cargar los parametros del script en funcion "getLetrasPendientes" - Detalle: ${JSON.stringify(params)}`;
            }
            
            return data;
        }
        catch(e)
        {
            log.error(`357`, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
            return data;
        }
     }

     let getParams = () => {
        
        let response = { error: false, mensaje:``, contextocrear:``, contextomodificar:`` };
        
        try {
            let currScript = runtime.getCurrentScript();
            response.idProceso = currScript.getParameter(`custscript_ptly_letra_anul_ue_1`);
        } catch (e) {
            response.error = true;
            response.mensaje = `Netsuite Error - Excepción:  ${e.message}`;
        }

        return response;
    }
 
     return {
         afterSubmit: afterSubmit
     };
     
 });
 