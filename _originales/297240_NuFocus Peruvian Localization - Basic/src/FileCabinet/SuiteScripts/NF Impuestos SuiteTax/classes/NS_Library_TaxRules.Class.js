/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 * @Changes
 * [14/09/2023] : Richard Galvez
 * Change the getCustomTaxCodes function, Before, this recovered the id and name and generate the object result, now
 * this recovered the id and tax code field ("custrecord_ns_tax_label").
 */

define([
  'N'
],

  function (
    N
  ) {

    const search = N.search;
    const record = N.record;
    const log = N.log;
    const error = N.error;

    const RECORD_NF_TAX_CODE = {
      type: 'customrecord_ns_pe_tax_code_st',
      fields: {
        'name': 'name',
        'taxcode': 'custrecord_ns_tax_label'
      }
    }

    const RECORD_TAX_DETERMINATION_RULE = {
      type: 'customrecord_fte_taxrules',
      fields: {
        'name': 'name',
        'subsidiary': 'custrecord_fte_taxrules_m_subsidiary',
        'effectiveDate': 'custrecord_fte_taxrate_d_effective_from',
        'operationCode': 'custrecord_fte_taxrules_t_operation_code'
      }
    }

    const RECORD_TAX_DETERMINATION_SETTING = {
      type: 'customrecord_fte_taxrate',
      fields: {
        'rule': 'custrecord_fte_taxrate_l_taxrule',
        'rate': 'custrecord_fte_taxrate_p_rate',
        'effectiveDate': 'custrecord_fte_taxrate_d_effective_from',
        'taxCode': 'custrecord_fte_taxrate_l_taxcode'
      }
    }


    /**
     * @param {Array} ids
     * @description
     * Create a search of RECORD_NF_TAX_CODE record, when get the internal id and the name of each
     * line.
     * Return a Object (key, value) when the key is the internal id and the value is the name. 
     * @returns {Object}
     */
    function getCustomTaxCodes(ids) {

      let taxCodeMap = {};

      search.create({
        type: RECORD_NF_TAX_CODE.type,
        filters: [['internalid', 'anyof'].concat(ids)],
        columns: ['internalid', RECORD_NF_TAX_CODE.fields.name, RECORD_NF_TAX_CODE.fields.taxcode]
      }).run().each(node => {
        taxCodeMap[node.getValue('internalid')] = node.getValue(RECORD_NF_TAX_CODE.fields.taxcode)
        return true;
      })
      return taxCodeMap;
    }

    function getTaxCodes(country) {

      let taxCodesMap = {};

      search.create({
        type: 'salestaxitem',
        filters: [
          ['country', 'anyof', country]
        ],
        columns: ['name']
      }).run().each(node => {
        let id = node.id;
        let name = node.getValue('name');
        taxCodesMap[name] = id;
        return true;
      })

      return taxCodesMap;

    }

    function getTaxDetermination(subsidiary, taxCodes) {

      let taxSettingsMap = {};

      search.create({
        type: RECORD_TAX_DETERMINATION_SETTING.type,
        filters: [
          [`${RECORD_TAX_DETERMINATION_SETTING.fields.rule}.${RECORD_TAX_DETERMINATION_RULE.fields.subsidiary}`, 'anyof', subsidiary],
          'AND',
          [RECORD_TAX_DETERMINATION_SETTING.fields.taxCode, 'anyof', taxCodes]
        ],
        columns: [
          'internalid',
          RECORD_TAX_DETERMINATION_SETTING.fields.rate,
          RECORD_TAX_DETERMINATION_SETTING.fields.taxCode,
          RECORD_TAX_DETERMINATION_SETTING.fields.taxCode + ".taxtype"
        ]
      }).run().each(node => {

        let columns = node.columns;

        let rate = node.getValue(columns[1]);
        let taxCode = node.getValue(columns[2]);
        let taxType = node.getValue(columns[3]);

        taxSettingsMap[taxCode] = {
          code: taxCode,
          type: taxType,
          rate: rate
        }
        return true
      });

      return taxSettingsMap;
    }

    class TaxDetails {

      constructor(ids, nexus, subsidiary) {

        let country = search.lookupFields({ type: 'nexus', id: nexus, columns: ['country'] });
        country = country['country'][0].value;

        let customTaxCode = getCustomTaxCodes(ids);
        log.debug("customCodes", customTaxCode)
        let taxCodes = getTaxCodes(country);

        let taxCodeResult = {};

        for (var x in customTaxCode) {
          let id = x;
          let name = customTaxCode[id];
          let taxCode = taxCodes[name];

          taxCodeResult[id] = taxCode
        }

        let details = getTaxDetermination(subsidiary, Object.values(taxCodeResult))

        for (var x in taxCodeResult) {

          let code = taxCodeResult[x];

          if (details[code]) {
            taxCodeResult[x] = details[code];
          } else {
            throw error.create({ name: 'TaxDetails.Error', message: 'The custom tax code (' + x + ') is not configured in Tax Codes.' })
          }

        }
        this.data = taxCodeResult;

      }

      export() {
        return this.data;
      }

      get(id) {
        return this.data[id];
      }

    }


    return TaxDetails

  });
