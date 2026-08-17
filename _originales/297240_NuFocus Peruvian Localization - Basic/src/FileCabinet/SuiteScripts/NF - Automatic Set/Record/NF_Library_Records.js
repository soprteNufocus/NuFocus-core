/**
 * @NApiVersion 2.1
 */
define(['N'],

  (N) => {

    const AUTOMATIC_SET_RECORD = {
      type: 'customrecord_nf_auto_set_setup',
      fields: {
        transactionFrom: 'custrecord_nf_auto_set_trans_from',
        transactionTo: 'custrecord_nf_auto_set_trans_to',
        location: 'custrecord_nf_auto_set_location',
        class: 'custrecord_nf_auto_set_class',
        department: 'custrecord_nf_auto_set_department',
        isDefault: 'custrecord_nf_auto_set_isdefault',
        executionContext: 'custrecord_nf_auto_set_context',
        subsidiary: 'custrecord_nf_auto_set_subsidiary',
        documentType: 'custrecord_nf_auto_set_doctype'
      },
      list: {
        lines: 'recmachcustrecord_nf_auto_set_line_parent'
      }
    }

    const AUTOMATIC_SET_LINE_RECORD = {
      type: 'customrecord_nf_auto_set_line',
      fields: {
        parent: 'custrecord_nf_auto_set_line_parent',
        field: 'custrecord_nf_auto_set_line_field',
        source: 'custrecord_nf_auto_set_line_source',
        value: 'custrecord_nf_auto_set_line_value'
      }
    }

    return {
      AUTOMATIC_SET_RECORD,
      AUTOMATIC_SET_LINE_RECORD
    }

  });
