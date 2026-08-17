/**
 * @NApiVersion 2.1
 * @NScriptType WorkflowActionScript
 */
define(['N/log','N/runtime','N/record'],

    (log,runtime,record) => {

        /**
         * Defines the WorkflowAction script trigger point.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.workflowId - Internal ID of workflow which triggered this action
         * @param {string} scriptContext.type - Event type
         * @param {Form} scriptContext.form - Current form that the script uses to interact with the record
         * @since 2016.1
         */
        const onAction = (scriptContext) => {
            try {
                var current = scriptContext.newRecord
                var lines = current.getLineCount({sublistId: 'apply'});
                if (!isSuiteTaxAccount()){
                  for(var i = 0; i < lines; i++){
                      var lineNum = current.selectLine({
                          sublistId: 'apply',
                          line: i
                      });
                      var datos = current.getCurrentSublistValue({
                          sublistId: 'apply',
                          fieldId: 'apply',
                          line: lineNum
                      });
                      if(datos){
                        var Currentapply = current.setCurrentSublistValue({
                            sublistId: 'apply',
                            fieldId: 'apply',
                            line: lineNum,
                            value: false,
                            forceSyncSourcing: true
                        });
                        log.debug('item',Currentapply)
                      } 
                  }
                } else {
                  var current2 = record.load({
                      type: record.Type.CREDIT_MEMO,
                      id: current.id
                  });
                  var lines = current2.getLineCount({sublistId: 'apply'});
                  for(var i = 0; i < lines; i++){
                      var datos = current2.getSublistValue({
                          sublistId: 'apply',
                          fieldId: 'apply',
                          line: i
                      });
                      if(datos){
                        var Currentapply = current2.setSublistValue({
                            sublistId: 'apply',
                            fieldId: 'apply',
                            line: i,
                            value: false
                        });
                        log.debug('item',datos)
                      } 
                  }
                  current2.save();

                }
                

            }catch (e) {
                log.debug('ERROR EN SCRIPT',e)
            }
        }

        function isSuiteTaxAccount() {
           return runtime.isFeatureInEffect('tax_overhauling');
         }



        return {onAction};
    });