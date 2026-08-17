/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/task`, `N/runtime`],

 function (task, runtime) {
   
    let nameProcess = `PTLY - Letras Renov Refin Call MR (WF)`; //Process name for LOGS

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
            let rec = scriptContext.newRecord;
            log.debug(nameProcess,`26. rec: ${JSON.stringify(rec)}`);

            let currentProcess = rec.getValue({
                fieldId: `custrecord_ptly_letra_ren_ref_proc`
            });
            log.debug(nameProcess,`31. currentProcess: ${currentProcess}`);

            let currScript = runtime.getCurrentScript();
            log.debug(nameProcess,`34. currScript: ${JSON.stringify(currScript)}`);

            let renovacionProcess = currScript.getParameter(`custscript_ptly_letra_ren_ref_call_mr_1`);
            log.debug(nameProcess,`37. renovacionProcess: ${renovacionProcess}`);

            let refinanciacionProcess = currScript.getParameter(`custscript_ptly_letra_ren_ref_call_mr_4`);
            log.debug(nameProcess,`40. refinanciacionProcess: ${refinanciacionProcess}`);

            //RENOVACION
            if (currentProcess == renovacionProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_letra_ren_ref_call_mr_2`);
                log.debug(nameProcess,`46. envioClienteProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_letra_ren_ref_call_mr_3`);
                log.debug(nameProcess,`49. envioClienteProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`56. result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`envioClienteProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`envioClienteProcess - Parametro Script ID nulo`);    
                }
            }

            //REFINANCIACION
            if (currentProcess == refinanciacionProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_letra_ren_ref_call_mr_5`);
                log.debug(nameProcess,`73. aceptarLetrasProcess-rechazarLetrasProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_letra_ren_ref_call_mr_6`);
                log.debug(nameProcess,`76. aceptarLetrasProcess-rechazarLetrasProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`83. aceptarLetrasProcess-rechazarLetrasProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`aceptarLetrasProcess-rechazarLetrasProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`aceptarLetrasProcess-rechazarLetrasProcess - Parametro Script ID nulo`);    
                }
            }
        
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

    let createTask = (scriptID, deploymentID) => {

        try
        {
            let mrTask = task.create({
                taskType: task.TaskType.MAP_REDUCE
            });

            mrTask.scriptId = scriptID;
            mrTask.deploymentId = deploymentID;

            let mrTaskId = mrTask.submit();
            //log.debug(nameProcess,`329. mrTaskId: ${JSON.stringify(mrTaskId)}`);

            return true;
        
        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
            return false;
        }
    }

    return {
        onAction : onAction
    };
    
});
