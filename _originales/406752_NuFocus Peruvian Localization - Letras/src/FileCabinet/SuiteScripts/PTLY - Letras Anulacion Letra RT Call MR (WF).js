/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/task`, `N/runtime`, `N/search`],

 function (task, runtime, search) {
   
    let nameProcess = `PTLY - Letras Anulacion Letra RT Call MR (WF)`; //Process name for LOGS

    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @Since 2016.1
     */
    let onAction = (scriptContext) => {

        log.audit(nameProcess, `onAction - INICIO del proceso`);

        try
        {
            const rectId = scriptContext.newRecord.id;
            const rectType = scriptContext.newRecord.type;
            const currScript = runtime.getCurrentScript();
            const scriptID = currScript.getParameter(`custscript_ptly_letra_anul_letra_rt_ca_1`);
            const deploymentID = currScript.getParameter(`custscript_ptly_letra_anul_letra_rt_ca_2`);

            log.debug(nameProcess,`32. currScript: ${JSON.stringify(currScript)}`);
            log.debug(nameProcess,`33. scriptID: ${scriptID} - deploymentID: ${deploymentID}`);
            log.debug(nameProcess,`34. rectId: ${rectId} - rectType: ${rectType}`);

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
                    log.debug(nameProcess,`47. mrTaskId: ${JSON.stringify(mrTaskId)}`);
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
