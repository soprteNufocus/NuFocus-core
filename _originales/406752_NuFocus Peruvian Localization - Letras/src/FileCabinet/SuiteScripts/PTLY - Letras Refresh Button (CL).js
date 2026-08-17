/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([],

function() {
    
	let actualizar = () => {

        location.reload();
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
    let saveRecord = (scriptContext) => {

    }

    return {
        actualizar: actualizar,
        saveRecord: saveRecord
    };    
});