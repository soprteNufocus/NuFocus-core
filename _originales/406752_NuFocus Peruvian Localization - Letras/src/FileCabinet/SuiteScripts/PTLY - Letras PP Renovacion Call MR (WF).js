/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/task`, `N/runtime`, `N/search`],

 function (task, runtime, search) {
   
    let nameProcess = `PTLY - Letras PP Renovacion Call MR (WF)`; //Process name for LOGS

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
            const recordTransac = scriptContext.newRecord;
            const recId = recordTransac.id;

            log.debug(nameProcess, `28. recId: ${recId}`);

                let currScript = runtime.getCurrentScript();
                let scriptID = currScript.getParameter(`custscript_ptly_letra_pp_ren_call_mr_1`);
                let deploymentID = currScript.getParameter(`custscript_ptly_letra_pp_ren_call_mr_2`);
    
                log.debug(nameProcess,`34. scriptID: ${scriptID}`);
                log.debug(nameProcess,`35. deploymentID: ${deploymentID}`);
    
                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let mrTask = task.create({
                            taskType: task.TaskType.MAP_REDUCE
                        });
    
                        mrTask.scriptId = scriptID;
                        mrTask.deploymentId = deploymentID;
    
                        let mrTaskId = mrTask.submit();
                        log.debug(nameProcess,`49. mrTaskId: ${JSON.stringify(mrTaskId)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`Parametro Script ID nulo`);    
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

    return {
        onAction : onAction
    };
    
});
